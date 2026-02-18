import { TransactionStatus } from '../enums/transaction-status.enum';

export interface TransactionData {
  routeId: string;
  provider: string;
  depositAddress: string;
  fromAmount: string;
  toAmountMin: string;
  estimatedDurationSeconds: number;
}

export interface TransactionStatusResponse {
  routeId: string;
  provider: string;
  status: TransactionStatus;
  fromTxHash?: string;
  toTxHash?: string;
  depositAddress?: string;
  substatus?: string;
}
