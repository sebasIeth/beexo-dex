export interface OneClickQuote {
  amountIn: string;
  amountInFormatted: string;
  amountInUsd: string;
  minAmountIn: string;
  amountOut: string;
  amountOutFormatted: string;
  amountOutUsd: string;
  minAmountOut: string;
  timeEstimate: number;
}

export interface OneClickQuoteResponse {
  quote: OneClickQuote;
  quoteRequest: Record<string, unknown>;
  signature: string;
  timestamp: string;
  correlationId: string;
  depositAddress?: string;
  [key: string]: unknown;
}
