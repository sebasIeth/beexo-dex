import {
  chainIdToBoltz,
  boltzToChainId,
  getAllBoltzChains,
} from './boltz-chain-map';

describe('boltz-chain-map', () => {
  describe('chainIdToBoltz', () => {
    it('maps Bitcoin chain ID 0 to BTC', () => {
      expect(chainIdToBoltz(0)).toBe('BTC');
    });

    it('maps Rootstock chain ID 30 to RBTC', () => {
      expect(chainIdToBoltz(30)).toBe('RBTC');
    });

    it('returns undefined for unknown chain ID', () => {
      expect(chainIdToBoltz(999)).toBeUndefined();
    });
  });

  describe('boltzToChainId', () => {
    it('maps BTC to chain ID 0', () => {
      expect(boltzToChainId('BTC')).toBe(0);
    });

    it('maps RBTC to chain ID 30', () => {
      expect(boltzToChainId('RBTC')).toBe(30);
    });

    it('returns undefined for unknown key', () => {
      expect(boltzToChainId('ETH')).toBeUndefined();
    });
  });

  describe('getAllBoltzChains', () => {
    it('returns both chains without boltzKey', () => {
      const chains = getAllBoltzChains();
      expect(chains).toHaveLength(2);
      expect(chains[0]).toEqual({
        id: 0,
        name: 'Bitcoin',
        nativeToken: 'BTC',
        explorerUrl: 'https://mempool.space',
      });
      expect(chains[1]).toEqual({
        id: 30,
        name: 'Rootstock',
        nativeToken: 'RBTC',
        explorerUrl: 'https://explorer.rootstock.io',
      });
    });

    it('does not expose boltzKey in result', () => {
      const chains = getAllBoltzChains();
      for (const chain of chains) {
        expect(chain).not.toHaveProperty('boltzKey');
      }
    });
  });
});
