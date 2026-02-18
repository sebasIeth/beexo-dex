import { Inject, Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import type { ConfigType } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import { randomBytes, createHash, randomUUID } from 'node:crypto';

import boltzConfig from '../../config/boltz.config';
import aggregatorConfig from '../../config/aggregator.config';
import {
  ProtocolAdapter,
  QuoteParams,
  StatusParams,
} from '../adapter.interface';
import { Token } from '../../common/interfaces/token.interface';
import { Chain } from '../../common/interfaces/chain.interface';
import { Route } from '../../common/interfaces/route.interface';
import {
  TransactionData,
  TransactionStatusResponse,
} from '../../common/interfaces/transaction.interface';
import { UpstreamProviderException } from '../../common/exceptions/upstream-provider.exception';
import {
  BoltzChainPair,
  BoltzChainPairsResponse,
} from './interfaces/boltz-pair.interface';
import {
  BoltzChainSwapRequest,
  BoltzChainSwapResponse,
  BoltzSwapStatus,
} from './interfaces/boltz-swap.interface';
import { BoltzMapper } from './boltz.mapper';
import { chainIdToBoltz, getAllBoltzChains } from './boltz-chain-map';

const PROVIDER = 'boltz';

@Injectable()
export class BoltzAdapter implements ProtocolAdapter {
  readonly name = PROVIDER;
  private readonly logger = new Logger(BoltzAdapter.name);

  private pairsCache: BoltzChainPairsResponse | null = null;
  private pairsCachedAt = 0;

  constructor(
    private readonly httpService: HttpService,
    private readonly mapper: BoltzMapper,
    @Inject(boltzConfig.KEY)
    private readonly bltzConfig: ConfigType<typeof boltzConfig>,
    @Inject(aggregatorConfig.KEY)
    private readonly aggConfig: ConfigType<typeof aggregatorConfig>,
  ) {}

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async getQuote(params: QuoteParams, dry: boolean): Promise<Route[]> {
    const from = chainIdToBoltz(params.fromChainId);
    const to = chainIdToBoltz(params.toChainId);

    if (!from || !to) return [];

    const pair = await this.fetchPair(from, to);
    if (!pair) return [];

    const amountSats = parseInt(params.fromAmount, 10);
    if (amountSats < pair.limits.minimal || amountSats > pair.limits.maximal) {
      return [];
    }

    const routeId = `${PROVIDER}:${randomUUID()}`;
    const route = this.mapper.mapPairToRoute(pair, params, routeId);
    return [route];
  }

  async commitQuote(params: QuoteParams): Promise<TransactionData> {
    const from = chainIdToBoltz(params.fromChainId);
    const to = chainIdToBoltz(params.toChainId);

    if (!from || !to) {
      throw new UpstreamProviderException(PROVIDER, 'Unsupported chain pair');
    }

    const pair = await this.fetchPair(from, to);
    if (!pair) {
      throw new UpstreamProviderException(PROVIDER, 'Pair not available');
    }

    const preimage = randomBytes(32);
    const preimageHash = createHash('sha256').update(preimage).digest('hex');

    const body: BoltzChainSwapRequest = {
      from,
      to,
      preimageHash,
      userLockAmount: parseInt(params.fromAmount, 10),
      pairHash: pair.hash,
      referralId: this.bltzConfig.referralId,
    };

    if (this.isEvmChain(to)) {
      body.claimAddress = params.toAddress;
    } else {
      body.claimPublicKey = params.toAddress;
    }

    if (!this.isEvmChain(from)) {
      body.refundPublicKey = params.fromAddress;
    }

    const swap = await this.createChainSwap(body);
    const routeId = `${PROVIDER}:${swap.id}`;
    return this.mapper.mapSwapToTransaction(swap, routeId);
  }

  async getStatus(params: StatusParams): Promise<TransactionStatusResponse> {
    const swapId = params.depositAddress;

    try {
      const { data } = await firstValueFrom(
        this.httpService.get<BoltzSwapStatus>(
          `${this.bltzConfig.baseUrl}/v2/swap/${swapId}`,
          { timeout: this.aggConfig.adapterTimeoutMs },
        ),
      );
      return this.mapper.mapSwapStatus(data, swapId);
    } catch (error) {
      this.handleError(error);
    }
  }

  getSupportedTokens(chainId?: number): Promise<Token[]> {
    const tokens = this.mapper.getSupportedTokens();
    if (chainId !== undefined) {
      return Promise.resolve(tokens.filter((t) => t.chainId === chainId));
    }
    return Promise.resolve(tokens);
  }

  getSupportedChains(): Promise<Chain[]> {
    return Promise.resolve(
      getAllBoltzChains().map((c) => ({
        ...c,
        status: 'active' as const,
      })),
    );
  }

  async isHealthy(): Promise<boolean> {
    try {
      const { status } = await firstValueFrom(
        this.httpService.get(`${this.bltzConfig.baseUrl}/v2/swap/chain`, {
          timeout: 5000,
        }),
      );
      return status === 200;
    } catch {
      return false;
    }
  }

  private async fetchPair(
    from: string,
    to: string,
  ): Promise<BoltzChainPair | undefined> {
    const pairs = await this.fetchChainPairs();
    return pairs?.[from]?.[to];
  }

  private async fetchChainPairs(): Promise<BoltzChainPairsResponse> {
    const age = Date.now() - this.pairsCachedAt;
    if (this.pairsCache && age < this.aggConfig.tokenCacheTtlMs) {
      return this.pairsCache;
    }

    try {
      const { data } = await firstValueFrom(
        this.httpService.get<BoltzChainPairsResponse>(
          `${this.bltzConfig.baseUrl}/v2/swap/chain`,
          { timeout: this.aggConfig.adapterTimeoutMs },
        ),
      );
      this.pairsCache = data;
      this.pairsCachedAt = Date.now();
      this.logger.log('Chain pairs refreshed');
      return data;
    } catch (error) {
      if (this.pairsCache) {
        this.logger.warn('Failed to refresh pairs, using cached data');
        return this.pairsCache;
      }
      this.handleError(error);
    }
  }

  private async createChainSwap(
    body: BoltzChainSwapRequest,
  ): Promise<BoltzChainSwapResponse> {
    try {
      const { data } = await firstValueFrom(
        this.httpService.post<BoltzChainSwapResponse>(
          `${this.bltzConfig.baseUrl}/v2/swap/chain`,
          body,
          { timeout: this.aggConfig.adapterTimeoutMs },
        ),
      );
      return data;
    } catch (error) {
      this.handleError(error);
    }
  }

  private isEvmChain(boltzKey: string): boolean {
    return boltzKey === 'RBTC';
  }

  private handleError(error: unknown): never {
    if (error instanceof AxiosError) {
      const msg =
        (error.response?.data as Record<string, string>)?.error ??
        (error.response?.data as Record<string, string>)?.message ??
        error.message;
      throw new UpstreamProviderException(PROVIDER, msg);
    }
    throw error;
  }
}
