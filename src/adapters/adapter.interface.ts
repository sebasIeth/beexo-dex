import { Token } from '../common/interfaces/token.interface';
import { Chain } from '../common/interfaces/chain.interface';
import { Route } from '../common/interfaces/route.interface';
import { TransactionData, TransactionStatusResponse } from '../common/interfaces/transaction.interface';

export interface QuoteParams {
  fromChainId: number;
  toChainId: number;
  fromTokenAddress: string;
  toTokenAddress: string;
  fromAmount: string;
  fromAddress: string;
  toAddress: string;
  slippageBps: number;
}

export interface StatusParams {
  depositAddress: string;
}

export interface ProtocolAdapter {
  readonly name: string;

  getQuote(params: QuoteParams, dry: boolean): Promise<Route[]>;

  commitQuote(params: QuoteParams): Promise<TransactionData>;

  getStatus(params: StatusParams): Promise<TransactionStatusResponse>;

  getSupportedTokens(chainId?: number): Promise<Token[]>;

  getSupportedChains(): Promise<Chain[]>;

  isHealthy(): Promise<boolean>;
}
