import { Injectable } from '@nestjs/common';

import { Token } from '../../common/interfaces/token.interface';
import { Route, Step, Fees } from '../../common/interfaces/route.interface';
import { StepType } from '../../common/enums/step-type.enum';
import { TransactionStatus } from '../../common/enums/transaction-status.enum';
import { TransactionData, TransactionStatusResponse } from '../../common/interfaces/transaction.interface';
import { OneClickToken } from '../../bridge/interfaces/oneclick-token.interface';
import { OneClickQuoteResponse } from '../../bridge/interfaces/oneclick-quote-response.interface';
import { QuoteParams } from '../adapter.interface';
import { oneClickToChainId } from './near-chain-map';

const PROVIDER = 'near_oneclick';

@Injectable()
export class NearOneClickMapper {
  private tokenByLookup = new Map<string, Token>();
  private assetIdByLookup = new Map<string, string>();

  buildTokenMap(rawTokens: OneClickToken[]): void {
    this.tokenByLookup.clear();
    this.assetIdByLookup.clear();
    for (const raw of rawTokens) {
      const r = raw as Record<string, unknown>;
      const chainId = oneClickToChainId(raw.blockchain);
      if (chainId === undefined) continue;

      const address = (r['contractAddress'] as string) ?? raw.address ?? raw.asset_name ?? '';
      const symbol = (r['symbol'] as string) ?? raw.asset_name ?? '';
      const assetId = (r['assetId'] as string) ?? raw.defuse_asset_id ?? '';

      if (!assetId) continue;

      const token: Token = {
        chainId,
        address,
        symbol,
        name: symbol,
        decimals: raw.decimals,
        logoUrl: raw.icon,
        priceUsd: r['price'] != null ? String(r['price']) : undefined,
      };

      const lookupKey = `${chainId}:${address}`;
      this.tokenByLookup.set(lookupKey, token);
      this.assetIdByLookup.set(lookupKey, assetId);
    }
  }

  resolveAssetId(chainId: number, address: string): string | undefined {
    return this.assetIdByLookup.get(`${chainId}:${address}`);
  }

  lookupToken(chainId: number, address: string): Token | undefined {
    return this.tokenByLookup.get(`${chainId}:${address}`);
  }

  mapQuoteToRoute(
    response: OneClickQuoteResponse,
    params: QuoteParams,
    routeId: string,
  ): Route {
    const { quote } = response;

    const fromToken = this.lookupToken(params.fromChainId, params.fromTokenAddress) ?? {
      chainId: params.fromChainId,
      address: params.fromTokenAddress,
      symbol: params.fromTokenAddress,
      name: params.fromTokenAddress,
      decimals: 0,
    };

    const toToken = this.lookupToken(params.toChainId, params.toTokenAddress) ?? {
      chainId: params.toChainId,
      address: params.toTokenAddress,
      symbol: params.toTokenAddress,
      name: params.toTokenAddress,
      decimals: 0,
    };

    const isCrossChain = params.fromChainId !== params.toChainId;
    const stepType = isCrossChain ? StepType.BRIDGE : StepType.SWAP;

    const step: Step = {
      type: stepType,
      provider: PROVIDER,
      fromToken,
      toToken,
      fromAmount: quote.amountIn,
      toAmount: quote.amountOut,
      estimatedDurationSeconds: quote.timeEstimate,
    };

    const fees: Fees = {
      networkFeesUsd: '0',
      protocolFeesUsd: '0',
      integratorFeesUsd: '0',
    };

    return {
      routeId,
      provider: PROVIDER,
      fromToken,
      toToken,
      fromAmount: quote.amountIn,
      toAmount: quote.amountOut,
      toAmountMin: quote.minAmountOut,
      toAmountUsd: quote.amountOutUsd,
      fees,
      steps: [step],
      estimatedDurationSeconds: quote.timeEstimate,
      tags: [],
    };
  }

  mapCommitToTransaction(
    response: OneClickQuoteResponse,
    routeId: string,
  ): TransactionData {
    return {
      routeId,
      provider: PROVIDER,
      depositAddress: response.depositAddress ?? '',
      fromAmount: response.quote.amountIn,
      toAmountMin: response.quote.minAmountOut,
      estimatedDurationSeconds: response.quote.timeEstimate,
    };
  }

  mapRawTokens(rawTokens: OneClickToken[]): Token[] {
    const tokens: Token[] = [];
    for (const raw of rawTokens) {
      const r = raw as Record<string, unknown>;
      const chainId = oneClickToChainId(raw.blockchain);
      if (chainId === undefined) continue;

      const address = (r['contractAddress'] as string) ?? raw.address ?? raw.asset_name ?? '';
      const symbol = (r['symbol'] as string) ?? raw.asset_name ?? '';

      tokens.push({
        chainId,
        address,
        symbol,
        name: symbol,
        decimals: raw.decimals,
        logoUrl: raw.icon,
        priceUsd: r['price'] != null ? String(r['price']) : undefined,
      });
    }
    return tokens;
  }

  mapStatusResponse(
    raw: Record<string, unknown>,
    depositAddress: string,
  ): TransactionStatusResponse {
    const status = this.mapOneClickStatus(raw['status'] as string | undefined);

    return {
      routeId: (raw['correlationId'] as string) ?? '',
      provider: PROVIDER,
      status,
      fromTxHash: raw['originTxHash'] as string | undefined,
      toTxHash: raw['destinationTxHash'] as string | undefined,
      depositAddress,
      substatus: raw['substatus'] as string | undefined,
    };
  }

  private mapOneClickStatus(raw: string | undefined): TransactionStatus {
    switch (raw?.toUpperCase()) {
      case 'COMPLETED':
      case 'DONE':
        return TransactionStatus.COMPLETED;
      case 'FAILED':
        return TransactionStatus.FAILED;
      case 'REFUNDED':
        return TransactionStatus.REFUNDED;
      case 'IN_PROGRESS':
      case 'PROCESSING':
        return TransactionStatus.IN_PROGRESS;
      default:
        return TransactionStatus.PENDING;
    }
  }
}
