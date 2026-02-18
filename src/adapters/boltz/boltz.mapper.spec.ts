import { BoltzMapper } from './boltz.mapper';
import { StepType } from '../../common/enums/step-type.enum';
import { TransactionStatus } from '../../common/enums/transaction-status.enum';
import { BoltzChainPair } from './interfaces/boltz-pair.interface';
import {
  BoltzChainSwapResponse,
  BoltzSwapStatus,
} from './interfaces/boltz-swap.interface';
import { QuoteParams } from '../adapter.interface';

describe('BoltzMapper', () => {
  let mapper: BoltzMapper;

  beforeEach(() => {
    mapper = new BoltzMapper();
  });

  const PAIR: BoltzChainPair = {
    hash: 'abc123',
    rate: 1,
    limits: { minimal: 25000, maximal: 25000000, maximalZeroConf: 0 },
    fees: {
      percentage: 0.1,
      minerFees: {
        server: 574,
        user: { claim: 64, lockup: 462 },
      },
    },
  };

  const PARAMS: QuoteParams = {
    fromChainId: 0,
    toChainId: 30,
    fromTokenAddress: 'BTC',
    toTokenAddress: 'RBTC',
    fromAmount: '100000',
    fromAddress: '02a163...',
    toAddress: '0x1234...',
    slippageBps: 100,
  };

  describe('getTokenForChain', () => {
    it('returns BTC token for chain 0', () => {
      const token = mapper.getTokenForChain(0);
      expect(token).toBeDefined();
      expect(token!.symbol).toBe('BTC');
      expect(token!.decimals).toBe(8);
    });

    it('returns RBTC token for chain 30', () => {
      const token = mapper.getTokenForChain(30);
      expect(token).toBeDefined();
      expect(token!.symbol).toBe('RBTC');
      expect(token!.decimals).toBe(18);
    });

    it('returns undefined for unknown chain', () => {
      expect(mapper.getTokenForChain(999)).toBeUndefined();
    });
  });

  describe('getSupportedTokens', () => {
    it('returns BTC and RBTC', () => {
      const tokens = mapper.getSupportedTokens();
      expect(tokens).toHaveLength(2);
      expect(tokens.map((t) => t.symbol)).toEqual(['BTC', 'RBTC']);
    });

    it('returns a copy, not the original array', () => {
      const a = mapper.getSupportedTokens();
      const b = mapper.getSupportedTokens();
      expect(a).not.toBe(b);
    });
  });

  describe('mapPairToRoute', () => {
    it('computes correct receive amount after fees', () => {
      const route = mapper.mapPairToRoute(PAIR, PARAMS, 'boltz:test1');

      // 100000 - ceil(100000 * 0.1 / 100) - 574 = 100000 - 100 - 574 = 99326
      expect(route.toAmount).toBe('99326');
      expect(route.toAmountMin).toBe('99326');
    });

    it('sets provider to boltz', () => {
      const route = mapper.mapPairToRoute(PAIR, PARAMS, 'boltz:test1');
      expect(route.provider).toBe('boltz');
    });

    it('uses correct from and to tokens', () => {
      const route = mapper.mapPairToRoute(PAIR, PARAMS, 'boltz:test1');
      expect(route.fromToken.symbol).toBe('BTC');
      expect(route.toToken.symbol).toBe('RBTC');
    });

    it('creates a single BRIDGE step', () => {
      const route = mapper.mapPairToRoute(PAIR, PARAMS, 'boltz:test1');
      expect(route.steps).toHaveLength(1);
      expect(route.steps[0].type).toBe(StepType.BRIDGE);
    });

    it('includes total fees in protocolFeesUsd', () => {
      const route = mapper.mapPairToRoute(PAIR, PARAMS, 'boltz:test1');
      // 100 + 574 + 64 + 462 = 1200
      expect(route.fees.protocolFeesUsd).toBe('1200');
    });

    it('clamps to zero when amount is very small', () => {
      const smallParams = { ...PARAMS, fromAmount: '100' };
      const route = mapper.mapPairToRoute(PAIR, smallParams, 'boltz:test2');
      expect(Number(route.toAmount)).toBe(0);
    });
  });

  describe('mapSwapToTransaction', () => {
    it('maps swap response to TransactionData', () => {
      const swap: BoltzChainSwapResponse = {
        id: 'swap123',
        claimDetails: {
          amount: 99326,
          lockupAddress: '0xe761e...',
          timeoutBlockHeight: 8545887,
        },
        lockupDetails: {
          amount: 100000,
          lockupAddress: 'bc1pabc...',
          timeoutBlockHeight: 937496,
          serverPublicKey: '02abc...',
        },
      };

      const tx = mapper.mapSwapToTransaction(swap, 'boltz:swap123');

      expect(tx.routeId).toBe('boltz:swap123');
      expect(tx.provider).toBe('boltz');
      expect(tx.depositAddress).toBe('bc1pabc...');
      expect(tx.fromAmount).toBe('100000');
      expect(tx.toAmountMin).toBe('99326');
    });
  });

  describe('mapSwapStatus', () => {
    const cases: [string, TransactionStatus][] = [
      ['swap.created', TransactionStatus.PENDING],
      ['transaction.mempool', TransactionStatus.IN_PROGRESS],
      ['transaction.confirmed', TransactionStatus.IN_PROGRESS],
      ['transaction.server.mempool', TransactionStatus.IN_PROGRESS],
      ['transaction.server.confirmed', TransactionStatus.IN_PROGRESS],
      ['transaction.claim.pending', TransactionStatus.IN_PROGRESS],
      ['transaction.claimed', TransactionStatus.COMPLETED],
      ['transaction.failed', TransactionStatus.FAILED],
      ['transaction.lockupFailed', TransactionStatus.FAILED],
      ['swap.expired', TransactionStatus.FAILED],
      ['transaction.refunded', TransactionStatus.REFUNDED],
      ['unknown.status', TransactionStatus.PENDING],
    ];

    it.each(cases)('maps Boltz status "%s" to %s', (boltzStatus, expected) => {
      const raw: BoltzSwapStatus = { status: boltzStatus };
      const result = mapper.mapSwapStatus(raw, 'swap1');

      expect(result.status).toBe(expected);
      expect(result.substatus).toBe(boltzStatus);
      expect(result.provider).toBe('boltz');
    });
  });
});
