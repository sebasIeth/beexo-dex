export interface BoltzChainSwapRequest {
  from: string;
  to: string;
  preimageHash: string;
  claimPublicKey?: string;
  refundPublicKey?: string;
  claimAddress?: string;
  userLockAmount?: number;
  serverLockAmount?: number;
  pairHash?: string;
  referralId?: string;
  webhook?: {
    url: string;
    hashSwapId?: boolean;
    status?: string[];
  };
}

export interface BoltzSwapTreeLeaf {
  version: number;
  output: string;
}

export interface BoltzSwapTree {
  claimLeaf: BoltzSwapTreeLeaf;
  refundLeaf: BoltzSwapTreeLeaf;
}

export interface BoltzChainSwapData {
  amount: number;
  swapTree?: BoltzSwapTree;
  lockupAddress?: string;
  serverPublicKey?: string;
  timeoutBlockHeight?: number;
  blindingKey?: string;
  refundAddress?: string;
  claimAddress?: string;
  bip21?: string;
}

export interface BoltzChainSwapResponse {
  id: string;
  referralId?: string;
  claimDetails: BoltzChainSwapData;
  lockupDetails: BoltzChainSwapData;
}

export interface BoltzSwapStatus {
  status: string;
  zeroConfRejected?: boolean;
  transaction?: {
    id: string;
    hex?: string;
  };
}
