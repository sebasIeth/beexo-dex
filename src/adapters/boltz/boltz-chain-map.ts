interface ChainEntry {
  id: number;
  name: string;
  nativeToken: string;
  explorerUrl: string;
}

const CHAIN_ENTRIES: (ChainEntry & { boltzKey: string })[] = [
  {
    boltzKey: 'BTC',
    id: 0,
    name: 'Bitcoin',
    nativeToken: 'BTC',
    explorerUrl: 'https://mempool.space',
  },
  {
    boltzKey: 'RBTC',
    id: 30,
    name: 'Rootstock',
    nativeToken: 'RBTC',
    explorerUrl: 'https://explorer.rootstock.io',
  },
];

const byChainId = new Map<number, ChainEntry & { boltzKey: string }>();
const byBoltzKey = new Map<string, ChainEntry & { boltzKey: string }>();

for (const entry of CHAIN_ENTRIES) {
  byChainId.set(entry.id, entry);
  byBoltzKey.set(entry.boltzKey, entry);
}

export function chainIdToBoltz(chainId: number): string | undefined {
  return byChainId.get(chainId)?.boltzKey;
}

export function boltzToChainId(key: string): number | undefined {
  return byBoltzKey.get(key)?.id;
}

export function getAllBoltzChains(): ChainEntry[] {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  return CHAIN_ENTRIES.map(({ boltzKey, ...rest }) => rest);
}
