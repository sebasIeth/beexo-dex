export interface BoltzPairFees {
  percentage: number;
  minerFees: {
    server: number;
    user: {
      claim: number;
      lockup: number;
    };
  };
}

export interface BoltzPairLimits {
  minimal: number;
  maximal: number;
  maximalZeroConf: number;
}

export interface BoltzChainPair {
  hash: string;
  rate: number;
  limits: BoltzPairLimits;
  fees: BoltzPairFees;
}

/** GET /v2/swap/chain  ->  Record<string, Record<string, BoltzChainPair>> */
export type BoltzChainPairsResponse = Record<
  string,
  Record<string, BoltzChainPair>
>;
