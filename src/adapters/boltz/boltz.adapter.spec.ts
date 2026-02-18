/* eslint-disable @typescript-eslint/unbound-method */
import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { of, throwError } from 'rxjs';
import { AxiosResponse, AxiosError, AxiosHeaders } from 'axios';

import { BoltzAdapter } from './boltz.adapter';
import { BoltzMapper } from './boltz.mapper';
import boltzConfig from '../../config/boltz.config';
import aggregatorConfig from '../../config/aggregator.config';
import { UpstreamProviderException } from '../../common/exceptions/upstream-provider.exception';

describe('BoltzAdapter', () => {
  let adapter: BoltzAdapter;
  let httpService: jest.Mocked<HttpService>;

  const PAIRS_RESPONSE = {
    BTC: {
      RBTC: {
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
      },
    },
    RBTC: {
      BTC: {
        hash: 'def456',
        rate: 1,
        limits: { minimal: 25000, maximal: 25000000, maximalZeroConf: 0 },
        fees: {
          percentage: 0.1,
          minerFees: {
            server: 494,
            user: { claim: 333, lockup: 121 },
          },
        },
      },
    },
  };

  function axiosResp<T>(data: T): AxiosResponse<T> {
    return {
      data,
      status: 200,
      statusText: 'OK',
      headers: {},
      config: { headers: new AxiosHeaders() },
    };
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BoltzAdapter,
        BoltzMapper,
        {
          provide: HttpService,
          useValue: {
            get: jest.fn(),
            post: jest.fn(),
          },
        },
        {
          provide: boltzConfig.KEY,
          useValue: {
            baseUrl: 'https://api.boltz.exchange',
            referralId: 'beexo',
          },
        },
        {
          provide: aggregatorConfig.KEY,
          useValue: {
            integratorFeeBps: 0,
            quoteTtlSeconds: 60,
            adapterTimeoutMs: 15000,
            tokenCacheTtlMs: 300000,
          },
        },
      ],
    }).compile();

    adapter = module.get(BoltzAdapter);
    httpService = module.get(HttpService);
  });

  describe('getQuote', () => {
    it('returns a route for BTC -> RBTC', async () => {
      httpService.get.mockReturnValue(of(axiosResp(PAIRS_RESPONSE)));

      const routes = await adapter.getQuote(
        {
          fromChainId: 0,
          toChainId: 30,
          fromTokenAddress: 'BTC',
          toTokenAddress: 'RBTC',
          fromAmount: '100000',
          fromAddress: '02abc...',
          toAddress: '0x123...',
          slippageBps: 100,
        },
        true,
      );

      expect(routes).toHaveLength(1);
      expect(routes[0].provider).toBe('boltz');
      expect(routes[0].routeId).toMatch(/^boltz:/);
      expect(Number(routes[0].toAmount)).toBeGreaterThan(0);
    });

    it('returns empty for unsupported chains', async () => {
      const routes = await adapter.getQuote(
        {
          fromChainId: 1,
          toChainId: 137,
          fromTokenAddress: 'ETH',
          toTokenAddress: 'MATIC',
          fromAmount: '100000',
          fromAddress: '0x...',
          toAddress: '0x...',
          slippageBps: 100,
        },
        true,
      );

      expect(routes).toEqual([]);
    });

    it('returns empty when amount is below minimum', async () => {
      httpService.get.mockReturnValue(of(axiosResp(PAIRS_RESPONSE)));

      const routes = await adapter.getQuote(
        {
          fromChainId: 0,
          toChainId: 30,
          fromTokenAddress: 'BTC',
          toTokenAddress: 'RBTC',
          fromAmount: '100',
          fromAddress: '02abc...',
          toAddress: '0x123...',
          slippageBps: 100,
        },
        true,
      );

      expect(routes).toEqual([]);
    });

    it('returns empty when amount exceeds maximum', async () => {
      httpService.get.mockReturnValue(of(axiosResp(PAIRS_RESPONSE)));

      const routes = await adapter.getQuote(
        {
          fromChainId: 0,
          toChainId: 30,
          fromTokenAddress: 'BTC',
          toTokenAddress: 'RBTC',
          fromAmount: '99999999999',
          fromAddress: '02abc...',
          toAddress: '0x123...',
          slippageBps: 100,
        },
        true,
      );

      expect(routes).toEqual([]);
    });

    it('returns empty when pair does not exist', async () => {
      httpService.get.mockReturnValue(of(axiosResp({ BTC: {} })));

      const routes = await adapter.getQuote(
        {
          fromChainId: 0,
          toChainId: 30,
          fromTokenAddress: 'BTC',
          toTokenAddress: 'RBTC',
          fromAmount: '100000',
          fromAddress: '02abc...',
          toAddress: '0x123...',
          slippageBps: 100,
        },
        true,
      );

      expect(routes).toEqual([]);
    });
  });

  describe('commitQuote', () => {
    it('creates a chain swap and returns transaction data', async () => {
      httpService.get.mockReturnValue(of(axiosResp(PAIRS_RESPONSE)));

      const swapResponse = {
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
          serverPublicKey: '02pub...',
        },
      };
      httpService.post.mockReturnValue(of(axiosResp(swapResponse)));

      const tx = await adapter.commitQuote({
        fromChainId: 0,
        toChainId: 30,
        fromTokenAddress: 'BTC',
        toTokenAddress: 'RBTC',
        fromAmount: '100000',
        fromAddress: '02refund...',
        toAddress: '0xclaimaddr',
        slippageBps: 100,
      });

      expect(tx.depositAddress).toBe('bc1pabc...');
      expect(tx.routeId).toBe('boltz:swap123');
      expect(tx.provider).toBe('boltz');

      const postCall = httpService.post.mock.calls[0];
      const body = postCall[1] as Record<string, unknown>;
      expect(body.from).toBe('BTC');
      expect(body.to).toBe('RBTC');
      expect(body.claimAddress).toBe('0xclaimaddr');
      expect(body.refundPublicKey).toBe('02refund...');
    });

    it('throws for unsupported chain pair', async () => {
      await expect(
        adapter.commitQuote({
          fromChainId: 1,
          toChainId: 137,
          fromTokenAddress: 'ETH',
          toTokenAddress: 'MATIC',
          fromAmount: '100000',
          fromAddress: '0x...',
          toAddress: '0x...',
          slippageBps: 100,
        }),
      ).rejects.toThrow(UpstreamProviderException);
    });
  });

  describe('getStatus', () => {
    it('returns mapped status', async () => {
      httpService.get.mockReturnValue(
        of(axiosResp({ status: 'transaction.claimed' })),
      );

      const result = await adapter.getStatus({
        depositAddress: 'swap123',
      });

      expect(result.status).toBe('COMPLETED');
      expect(result.substatus).toBe('transaction.claimed');
      expect(result.provider).toBe('boltz');
    });

    it('throws UpstreamProviderException on API error', async () => {
      const axiosError = new AxiosError('Not found');
      axiosError.response = {
        data: { error: 'swap not found' },
        status: 404,
        statusText: 'Not Found',
        headers: {},
        config: { headers: new AxiosHeaders() },
      };
      httpService.get.mockReturnValue(throwError(() => axiosError));

      await expect(
        adapter.getStatus({ depositAddress: 'invalid' }),
      ).rejects.toThrow(UpstreamProviderException);
    });
  });

  describe('getSupportedTokens', () => {
    it('returns BTC and RBTC', async () => {
      const tokens = await adapter.getSupportedTokens();
      expect(tokens.map((t) => t.symbol)).toEqual(['BTC', 'RBTC']);
    });

    it('filters by chainId', async () => {
      const tokens = await adapter.getSupportedTokens(0);
      expect(tokens).toHaveLength(1);
      expect(tokens[0].symbol).toBe('BTC');
    });
  });

  describe('getSupportedChains', () => {
    it('returns Bitcoin and Rootstock', async () => {
      const chains = await adapter.getSupportedChains();
      expect(chains).toHaveLength(2);
      expect(chains.map((c) => c.name)).toEqual(['Bitcoin', 'Rootstock']);
      expect(chains[0].status).toBe('active');
    });
  });

  describe('isHealthy', () => {
    it('returns true on successful API call', async () => {
      httpService.get.mockReturnValue(of(axiosResp({})));
      expect(await adapter.isHealthy()).toBe(true);
    });

    it('returns false on API error', async () => {
      httpService.get.mockReturnValue(
        throwError(() => new Error('network error')),
      );
      expect(await adapter.isHealthy()).toBe(false);
    });
  });

  describe('pairs caching', () => {
    it('caches pairs and does not re-fetch within TTL', async () => {
      httpService.get.mockReturnValue(of(axiosResp(PAIRS_RESPONSE)));

      await adapter.getQuote(
        {
          fromChainId: 0,
          toChainId: 30,
          fromTokenAddress: 'BTC',
          toTokenAddress: 'RBTC',
          fromAmount: '100000',
          fromAddress: '02abc...',
          toAddress: '0x123...',
          slippageBps: 100,
        },
        true,
      );

      await adapter.getQuote(
        {
          fromChainId: 0,
          toChainId: 30,
          fromTokenAddress: 'BTC',
          toTokenAddress: 'RBTC',
          fromAmount: '100000',
          fromAddress: '02abc...',
          toAddress: '0x123...',
          slippageBps: 100,
        },
        true,
      );

      expect(httpService.get).toHaveBeenCalledTimes(1);
    });
  });
});
