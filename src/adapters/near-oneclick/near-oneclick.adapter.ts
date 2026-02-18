import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import type { ConfigType } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import { randomUUID } from 'node:crypto';

import oneclickConfig from '../../config/oneclick.config';
import aggregatorConfig from '../../config/aggregator.config';
import { ProtocolAdapter, QuoteParams, StatusParams } from '../adapter.interface';
import { Token } from '../../common/interfaces/token.interface';
import { Chain } from '../../common/interfaces/chain.interface';
import { Route } from '../../common/interfaces/route.interface';
import { TransactionData, TransactionStatusResponse } from '../../common/interfaces/transaction.interface';
import { UpstreamProviderException } from '../../common/exceptions/upstream-provider.exception';
import { OneClickQuoteRequest } from '../../bridge/interfaces/oneclick-quote-request.interface';
import { OneClickQuoteResponse } from '../../bridge/interfaces/oneclick-quote-response.interface';
import { OneClickToken } from '../../bridge/interfaces/oneclick-token.interface';
import { NearOneClickMapper } from './near-oneclick.mapper';
import { chainIdToOneClick, getAllChains } from './near-chain-map';

const PROVIDER = 'near_oneclick';

@Injectable()
export class NearOneClickAdapter implements ProtocolAdapter, OnModuleInit {
  readonly name = PROVIDER;
  private readonly logger = new Logger(NearOneClickAdapter.name);
  private tokensCachedAt = 0;

  constructor(
    private readonly httpService: HttpService,
    private readonly mapper: NearOneClickMapper,
    @Inject(oneclickConfig.KEY)
    private readonly ocConfig: ConfigType<typeof oneclickConfig>,
    @Inject(aggregatorConfig.KEY)
    private readonly aggConfig: ConfigType<typeof aggregatorConfig>,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      await this.refreshTokenMap();
    } catch (err) {
      this.logger.warn('Failed to preload token map on init; will retry on first request', err);
    }
  }

  async getQuote(params: QuoteParams, dry: boolean): Promise<Route[]> {
    await this.ensureTokenMap();

    const originAsset = this.mapper.resolveAssetId(params.fromChainId, params.fromTokenAddress);
    const destinationAsset = this.mapper.resolveAssetId(params.toChainId, params.toTokenAddress);

    if (!originAsset || !destinationAsset) {
      return [];
    }

    const deadline = new Date(Date.now() + this.aggConfig.quoteTtlSeconds * 1000).toISOString();
    const body: OneClickQuoteRequest = {
      dry,
      swapType: 'EXACT_INPUT',
      slippageTolerance: params.slippageBps,
      originAsset,
      depositType: 'ORIGIN_CHAIN',
      destinationAsset,
      amount: params.fromAmount,
      refundTo: params.fromAddress,
      refundType: 'ORIGIN_CHAIN',
      recipient: params.toAddress,
      recipientType: 'DESTINATION_CHAIN',
      deadline,
      referral: 'beexo',
    };

    try {
      const response = await this.postQuote(body);
      const routeId = `${PROVIDER}:${randomUUID()}`;
      const route = this.mapper.mapQuoteToRoute(response, params, routeId);
      return [route];
    } catch (err) {
      this.logger.error(`getQuote failed: ${err}`);
      return [];
    }
  }

  async commitQuote(params: QuoteParams): Promise<TransactionData> {
    await this.ensureTokenMap();

    const originAsset = this.mapper.resolveAssetId(params.fromChainId, params.fromTokenAddress);
    const destinationAsset = this.mapper.resolveAssetId(params.toChainId, params.toTokenAddress);

    if (!originAsset || !destinationAsset) {
      throw new UpstreamProviderException(PROVIDER, 'Token pair not supported');
    }

    const deadline = new Date(Date.now() + this.aggConfig.quoteTtlSeconds * 1000).toISOString();
    const body: OneClickQuoteRequest = {
      dry: false,
      swapType: 'EXACT_INPUT',
      slippageTolerance: params.slippageBps,
      originAsset,
      depositType: 'ORIGIN_CHAIN',
      destinationAsset,
      amount: params.fromAmount,
      refundTo: params.fromAddress,
      refundType: 'ORIGIN_CHAIN',
      recipient: params.toAddress,
      recipientType: 'DESTINATION_CHAIN',
      deadline,
      referral: 'beexo',
    };

    const response = await this.postQuote(body);
    const routeId = `${PROVIDER}:${randomUUID()}`;
    return this.mapper.mapCommitToTransaction(response, routeId);
  }

  async getStatus(params: StatusParams): Promise<TransactionStatusResponse> {
    try {
      const { data } = await firstValueFrom(
        this.httpService.get(
          `${this.ocConfig.baseUrl}/v0/status/${params.depositAddress}`,
          { headers: this.buildHeaders(), timeout: this.aggConfig.adapterTimeoutMs },
        ),
      );
      return this.mapper.mapStatusResponse(data, params.depositAddress);
    } catch (error) {
      this.handleError(error);
    }
  }

  async getSupportedTokens(chainId?: number): Promise<Token[]> {
    const rawTokens = await this.fetchRawTokens();
    const tokens = this.mapper.mapRawTokens(rawTokens);
    if (chainId !== undefined) {
      return tokens.filter((t) => t.chainId === chainId);
    }
    return tokens;
  }

  async getSupportedChains(): Promise<Chain[]> {
    return getAllChains().map((c) => ({
      ...c,
      status: 'active' as const,
    }));
  }

  async isHealthy(): Promise<boolean> {
    try {
      const { status } = await firstValueFrom(
        this.httpService.get(`${this.ocConfig.baseUrl}/v0/tokens`, {
          headers: this.buildHeaders(),
          timeout: 5000,
        }),
      );
      return status === 200;
    } catch {
      return false;
    }
  }

  private async postQuote(body: OneClickQuoteRequest): Promise<OneClickQuoteResponse> {
    try {
      const { data } = await firstValueFrom(
        this.httpService.post<OneClickQuoteResponse>(
          `${this.ocConfig.baseUrl}/v0/quote`,
          body,
          { headers: this.buildHeaders(), timeout: this.aggConfig.adapterTimeoutMs },
        ),
      );
      return data;
    } catch (error) {
      this.handleError(error);
    }
  }

  private async fetchRawTokens(): Promise<OneClickToken[]> {
    try {
      const { data } = await firstValueFrom(
        this.httpService.get<OneClickToken[]>(
          `${this.ocConfig.baseUrl}/v0/tokens`,
          { headers: this.buildHeaders(), timeout: this.aggConfig.adapterTimeoutMs },
        ),
      );
      return data;
    } catch (error) {
      this.handleError(error);
    }
  }

  private async ensureTokenMap(): Promise<void> {
    const age = Date.now() - this.tokensCachedAt;
    if (age > this.aggConfig.tokenCacheTtlMs) {
      await this.refreshTokenMap();
    }
  }

  private async refreshTokenMap(): Promise<void> {
    const rawTokens = await this.fetchRawTokens();
    this.mapper.buildTokenMap(rawTokens);
    this.tokensCachedAt = Date.now();
    this.logger.log(`Token map refreshed: ${rawTokens.length} tokens`);
  }

  private buildHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (this.ocConfig.jwtToken) {
      headers['Authorization'] = `Bearer ${this.ocConfig.jwtToken}`;
    }
    return headers;
  }

  private handleError(error: unknown): never {
    if (error instanceof AxiosError) {
      const msg = error.response?.data?.message ?? error.message;
      throw new UpstreamProviderException(PROVIDER, msg);
    }
    throw error;
  }
}
