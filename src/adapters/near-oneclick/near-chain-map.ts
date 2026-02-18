interface ChainEntry {
  id: number;
  name: string;
  nativeToken: string;
  explorerUrl: string;
}

const CHAIN_ENTRIES: (ChainEntry & { oneClickKey: string })[] = [
  { oneClickKey: 'eth', id: 1, name: 'Ethereum', nativeToken: 'ETH', explorerUrl: 'https://etherscan.io' },
  { oneClickKey: 'arb', id: 42161, name: 'Arbitrum', nativeToken: 'ETH', explorerUrl: 'https://arbiscan.io' },
  { oneClickKey: 'base', id: 8453, name: 'Base', nativeToken: 'ETH', explorerUrl: 'https://basescan.org' },
  { oneClickKey: 'near', id: 397, name: 'NEAR', nativeToken: 'NEAR', explorerUrl: 'https://nearblocks.io' },
  { oneClickKey: 'sol', id: 501, name: 'Solana', nativeToken: 'SOL', explorerUrl: 'https://solscan.io' },
  { oneClickKey: 'btc', id: 0, name: 'Bitcoin', nativeToken: 'BTC', explorerUrl: 'https://mempool.space' },
  { oneClickKey: 'trx', id: 728126428, name: 'TRON', nativeToken: 'TRX', explorerUrl: 'https://tronscan.org' },
  { oneClickKey: 'turbochain', id: 7078815900, name: 'Aurora Turbochain', nativeToken: 'ETH', explorerUrl: 'https://explorer.turbo.aurora.dev' },
  { oneClickKey: 'aurora', id: 1313161554, name: 'Aurora', nativeToken: 'ETH', explorerUrl: 'https://explorer.aurora.dev' },
  { oneClickKey: 'xrp', id: 144, name: 'XRP Ledger', nativeToken: 'XRP', explorerUrl: 'https://xrpscan.com' },
  { oneClickKey: 'doge', id: 3, name: 'Dogecoin', nativeToken: 'DOGE', explorerUrl: 'https://dogechain.info' },
];

const byChainId = new Map<number, ChainEntry & { oneClickKey: string }>();
const byOneClickKey = new Map<string, ChainEntry & { oneClickKey: string }>();

for (const entry of CHAIN_ENTRIES) {
  byChainId.set(entry.id, entry);
  byOneClickKey.set(entry.oneClickKey, entry);
}

export function chainIdToOneClick(chainId: number): string | undefined {
  return byChainId.get(chainId)?.oneClickKey;
}

export function oneClickToChainId(key: string): number | undefined {
  return byOneClickKey.get(key)?.id;
}

export function getAllChains(): ChainEntry[] {
  return CHAIN_ENTRIES.map(({ oneClickKey: _, ...rest }) => rest);
}

export function getChainEntry(chainId: number): ChainEntry | undefined {
  const entry = byChainId.get(chainId);
  if (!entry) return undefined;
  const { oneClickKey: _, ...rest } = entry;
  return rest;
}
