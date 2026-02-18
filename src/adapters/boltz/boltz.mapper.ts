import { Injectable } from '@nestjs/common';

import { Token } from '../../common/interfaces/token.interface';
import { Route, Step, Fees } from '../../common/interfaces/route.interface';
import { StepType } from '../../common/enums/step-type.enum';
import { TransactionStatus } from '../../common/enums/transaction-status.enum';
import {
  TransactionData,
  TransactionStatusResponse,
} from '../../common/interfaces/transaction.interface';
import { QuoteParams } from '../adapter.interface';
import { BoltzChainPair } from './interfaces/boltz-pair.interface';
import {
  BoltzChainSwapResponse,
  BoltzSwapStatus,
} from './interfaces/boltz-swap.interface';

const PROVIDER = 'boltz';

const BTC_TOKEN: Token = {
  chainId: 0,
  address: 'BTC',
  symbol: 'BTC',
  name: 'Bitcoin',
  decimals: 8,
};

const RBTC_TOKEN: Token = {
  chainId: 30,
  address: 'RBTC',
  symbol: 'RBTC',
  name: 'Rootstock BTC',
  decimals: 18,
};

const SUPPORTED_TOKENS = [BTC_TOKEN, RBTC_TOKEN];

@Injectable()
export class BoltzMapper {
  getTokenForChain(chainId: number): Token | undefined {
    return SUPPORTED_TOKENS.find((t) => t.chainId === chainId);
  }

  getSupportedTokens(): Token[] {
    return [...SUPPORTED_TOKENS];
  }

  mapPairToRoute(
    pair: BoltzChainPair,
    params: QuoteParams,
    routeId: string,
  ): Route {
    const fromToken = this.getTokenForChain(params.fromChainId) ?? {
      chainId: params.fromChainId,
      address: params.fromTokenAddress,
      symbol: params.fromTokenAddress,
      name: params.fromTokenAddress,
      decimals: 0,
    };

    const toToken = this.getTokenForChain(params.toChainId) ?? {
      chainId: params.toChainId,
      address: params.toTokenAddress,
      symbol: params.toTokenAddress,
      name: params.toTokenAddress,
      decimals: 0,
    };

    const amountSats = parseInt(params.fromAmount, 10);
    const percentageFee = Math.ceil((amountSats * pair.fees.percentage) / 100);
    const serverFee = pair.fees.minerFees.server;
    const receiveSats = Math.max(amountSats - percentageFee - serverFee, 0);

    const totalFeeSats =
      percentageFee +
      serverFee +
      pair.fees.minerFees.user.claim +
      pair.fees.minerFees.user.lockup;

    const step: Step = {
      type: StepType.BRIDGE,
      provider: PROVIDER,
      fromToken,
      toToken,
      fromAmount: String(amountSats),
      toAmount: String(receiveSats),
      estimatedDurationSeconds: 1800,
    };

    const fees: Fees = {
      networkFeesUsd: '0',
      protocolFeesUsd: String(totalFeeSats),
      integratorFeesUsd: '0',
    };

    return {
      routeId,
      provider: PROVIDER,
      fromToken,
      toToken,
      fromAmount: String(amountSats),
      toAmount: String(receiveSats),
      toAmountMin: String(receiveSats),
      toAmountUsd: '0',
      fees,
      steps: [step],
      estimatedDurationSeconds: 1800,
      tags: [],
    };
  }

  mapSwapToTransaction(
    swap: BoltzChainSwapResponse,
    routeId: string,
  ): TransactionData {
    const depositAddress = swap.lockupDetails.lockupAddress ?? '';
    const fromAmount = String(swap.lockupDetails.amount);
    const toAmountMin = String(swap.claimDetails.amount);

    return {
      routeId,
      provider: PROVIDER,
      depositAddress,
      fromAmount,
      toAmountMin,
      estimatedDurationSeconds: 1800,
    };
  }

  mapSwapStatus(
    raw: BoltzSwapStatus,
    swapId: string,
  ): TransactionStatusResponse {
    const status = this.mapBoltzStatus(raw.status);

    return {
      routeId: swapId,
      provider: PROVIDER,
      status,
      depositAddress: swapId,
      substatus: raw.status,
    };
  }

  private mapBoltzStatus(raw: string): TransactionStatus {
    switch (raw) {
      case 'transaction.claimed':
        return TransactionStatus.COMPLETED;
      case 'transaction.failed':
      case 'invoice.failedToPay':
      case 'transaction.lockupFailed':
        return TransactionStatus.FAILED;
      case 'swap.expired':
        return TransactionStatus.FAILED;
      case 'transaction.refunded':
        return TransactionStatus.REFUNDED;
      case 'transaction.mempool':
      case 'transaction.confirmed':
      case 'transaction.server.mempool':
      case 'transaction.server.confirmed':
      case 'transaction.claim.pending':
        return TransactionStatus.IN_PROGRESS;
      case 'swap.created':
      default:
        return TransactionStatus.PENDING;
    }
  }
}
