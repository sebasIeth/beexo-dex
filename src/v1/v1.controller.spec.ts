/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call */
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';

import { V1Controller } from './v1.controller';
import { RouterService } from '../router/router.service';
import { WebhookService } from './webhook/webhook.service';
import { TransactionStatus } from '../common/enums/transaction-status.enum';

describe('V1Controller', () => {
  let app: INestApplication<App>;

  const mockRouterService = {
    getQuotes: jest.fn(),
    commitTransaction: jest.fn(),
    getStatus: jest.fn(),
    getTokens: jest.fn(),
    getChains: jest.fn(),
    getHealth: jest.fn(),
  };

  const mockWebhookService = {
    register: jest.fn(),
  };

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [V1Controller],
      providers: [
        { provide: RouterService, useValue: mockRouterService },
        { provide: WebhookService, useValue: mockWebhookService },
      ],
    }).compile();

    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/v1/quote', () => {
    const quoteBody = {
      fromChainId: 0,
      toChainId: 30,
      fromTokenAddress: 'BTC',
      toTokenAddress: 'RBTC',
      fromAmount: '100000',
      fromAddress: '02abc...',
      toAddress: '0x123...',
    };

    it('returns 201 with routes', async () => {
      const mockRoute = {
        routeId: 'boltz:test1',
        provider: 'boltz',
        fromToken: {
          chainId: 0,
          address: 'BTC',
          symbol: 'BTC',
          name: 'Bitcoin',
          decimals: 8,
        },
        toToken: {
          chainId: 30,
          address: 'RBTC',
          symbol: 'RBTC',
          name: 'Rootstock BTC',
          decimals: 18,
        },
        fromAmount: '100000',
        toAmount: '99326',
        toAmountMin: '99326',
        toAmountUsd: '0',
        fees: {
          networkFeesUsd: '0',
          protocolFeesUsd: '1200',
          integratorFeesUsd: '0',
        },
        steps: [],
        estimatedDurationSeconds: 1800,
        tags: ['BEST_PRICE'],
      };
      mockRouterService.getQuotes.mockResolvedValue([mockRoute]);

      const res = await request(app.getHttpServer())
        .post('/api/v1/quote')
        .send(quoteBody)
        .expect(201);

      expect(res.body).toHaveLength(1);
      expect(res.body[0].provider).toBe('boltz');
      expect(mockRouterService.getQuotes).toHaveBeenCalledWith(
        expect.objectContaining({
          fromChainId: 0,
          toChainId: 30,
          fromAmount: '100000',
          slippageBps: 100,
        }),
      );
    });

    it('rejects missing required fields', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/quote')
        .send({ fromChainId: 0 })
        .expect(400);
    });
  });

  describe('POST /api/v1/transaction', () => {
    it('commits a transaction', async () => {
      mockRouterService.commitTransaction.mockResolvedValue({
        routeId: 'boltz:swap1',
        provider: 'boltz',
        depositAddress: 'bc1pabc...',
        fromAmount: '100000',
        toAmountMin: '99326',
        estimatedDurationSeconds: 1800,
      });

      const res = await request(app.getHttpServer())
        .post('/api/v1/transaction')
        .send({ routeId: 'boltz:swap1' })
        .expect(201);

      expect(res.body.depositAddress).toBe('bc1pabc...');
    });
  });

  describe('GET /api/v1/status/:depositAddress', () => {
    it('returns swap status', async () => {
      mockRouterService.getStatus.mockResolvedValue({
        routeId: 'swap1',
        provider: 'boltz',
        status: TransactionStatus.IN_PROGRESS,
        substatus: 'transaction.server.mempool',
      });

      const res = await request(app.getHttpServer())
        .get('/api/v1/status/swap1')
        .expect(200);

      expect(res.body.status).toBe('IN_PROGRESS');
    });
  });

  describe('GET /api/v1/tokens', () => {
    it('returns tokens', async () => {
      mockRouterService.getTokens.mockResolvedValue([
        {
          chainId: 0,
          address: 'BTC',
          symbol: 'BTC',
          name: 'Bitcoin',
          decimals: 8,
        },
        {
          chainId: 30,
          address: 'RBTC',
          symbol: 'RBTC',
          name: 'Rootstock BTC',
          decimals: 18,
        },
      ]);

      const res = await request(app.getHttpServer())
        .get('/api/v1/tokens')
        .expect(200);

      expect(res.body).toHaveLength(2);
    });

    it('filters by chainId', async () => {
      mockRouterService.getTokens.mockResolvedValue([
        {
          chainId: 0,
          address: 'BTC',
          symbol: 'BTC',
          name: 'Bitcoin',
          decimals: 8,
        },
      ]);

      await request(app.getHttpServer())
        .get('/api/v1/tokens?chainId=0')
        .expect(200);

      expect(mockRouterService.getTokens).toHaveBeenCalledWith(0);
    });
  });

  describe('GET /api/v1/chains', () => {
    it('returns chains', async () => {
      mockRouterService.getChains.mockResolvedValue([
        {
          id: 0,
          name: 'Bitcoin',
          nativeToken: 'BTC',
          explorerUrl: 'https://mempool.space',
          status: 'active',
        },
        {
          id: 30,
          name: 'Rootstock',
          nativeToken: 'RBTC',
          explorerUrl: 'https://explorer.rootstock.io',
          status: 'active',
        },
      ]);

      const res = await request(app.getHttpServer())
        .get('/api/v1/chains')
        .expect(200);

      expect(res.body).toHaveLength(2);
      expect(res.body.map((c: { name: string }) => c.name)).toContain(
        'Rootstock',
      );
    });
  });

  describe('GET /api/v1/health', () => {
    it('returns provider health', async () => {
      mockRouterService.getHealth.mockResolvedValue({
        providers: { 'near-oneclick': true, boltz: true },
      });

      const res = await request(app.getHttpServer())
        .get('/api/v1/health')
        .expect(200);

      expect(res.body.providers.boltz).toBe(true);
    });
  });

  describe('POST /api/v1/webhooks', () => {
    it('registers a webhook', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/webhooks')
        .send({
          url: 'http://localhost:9999/hook',
          routeId: 'boltz:swap1',
        })
        .expect(201);

      expect(res.body.registered).toBe(true);
      expect(mockWebhookService.register).toHaveBeenCalledWith(
        'http://localhost:9999/hook',
        'boltz:swap1',
        undefined,
      );
    });
  });
});
