import { Inject, Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import type { ConfigType } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';

import oneclickConfig from '../config/oneclick.config';
import { OneClickQuoteRequest } from './interfaces/oneclick-quote-request.interface';
import { OneClickQuoteResponse } from './interfaces/oneclick-quote-response.interface';
import { OneClickToken } from './interfaces/oneclick-token.interface';
import { OneClickApiException } from './exceptions/oneclick-api.exception';
import { GetQuoteDto } from './dto/get-quote.dto';
import { CommitBridgeDto } from './dto/commit-bridge.dto';

@Injectable()
export class BridgeService {
  constructor(
    private readonly httpService: HttpService,
    @Inject(oneclickConfig.KEY)
    private readonly config: ConfigType<typeof oneclickConfig>,
  ) {}

  async getQuote(dto: GetQuoteDto): Promise<OneClickQuoteResponse> {
    const body = this.buildQuoteRequest(dto, true);
    return this.postQuote(body);
  }

  async commitBridge(dto: CommitBridgeDto): Promise<OneClickQuoteResponse> {
    const body = this.buildQuoteRequest(dto, false);
    return this.postQuote(body);
  }

  async getTokens(): Promise<OneClickToken[]> {
    try {
      const { data } = await firstValueFrom(
        this.httpService.get<OneClickToken[]>(
          `${this.config.baseUrl}/v0/tokens`,
          { headers: this.buildHeaders() },
        ),
      );
      return data;
    } catch (error) {
      this.handleApiError(error);
    }
  }

  private buildQuoteRequest(
    dto: GetQuoteDto | CommitBridgeDto,
    dry: boolean,
  ): OneClickQuoteRequest {
    return {
      dry,
      swapType: dto.swapType ?? 'EXACT_INPUT',
      slippageTolerance: dto.slippageTolerance ?? 100,
      originAsset: dto.originAsset,
      depositType: dto.depositType ?? 'ORIGIN_CHAIN',
      destinationAsset: dto.destinationAsset,
      amount: dto.amount,
      refundTo: dto.refundTo,
      refundType: dto.refundType ?? 'ORIGIN_CHAIN',
      recipient: dto.recipient,
      recipientType: dto.recipientType ?? 'DESTINATION_CHAIN',
      deadline: dto.deadline,
      referral: 'beexo',
    };
  }

  private async postQuote(
    body: OneClickQuoteRequest,
  ): Promise<OneClickQuoteResponse> {
    try {
      const { data } = await firstValueFrom(
        this.httpService.post<OneClickQuoteResponse>(
          `${this.config.baseUrl}/v0/quote`,
          body,
          { headers: this.buildHeaders() },
        ),
      );
      return data;
    } catch (error) {
      this.handleApiError(error);
    }
  }

  private buildHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.config.jwtToken) {
      headers['Authorization'] = `Bearer ${this.config.jwtToken}`;
    }

    return headers;
  }

  private handleApiError(error: unknown): never {
    if (error instanceof AxiosError) {
      throw new OneClickApiException(error);
    }
    throw error;
  }
}
