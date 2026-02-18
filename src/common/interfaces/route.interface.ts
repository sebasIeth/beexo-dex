import { StepType } from '../enums/step-type.enum';
import { Token } from './token.interface';

export interface Fees {
  networkFeesUsd: string;
  protocolFeesUsd: string;
  integratorFeesUsd: string;
}

export interface Step {
  type: StepType;
  provider: string;
  fromToken: Token;
  toToken: Token;
  fromAmount: string;
  toAmount: string;
  estimatedDurationSeconds: number;
}

export interface Route {
  routeId: string;
  provider: string;
  fromToken: Token;
  toToken: Token;
  fromAmount: string;
  toAmount: string;
  toAmountMin: string;
  toAmountUsd: string;
  fees: Fees;
  steps: Step[];
  estimatedDurationSeconds: number;
  tags: string[];
}
