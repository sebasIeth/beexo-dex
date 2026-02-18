import { Injectable, Logger, NotFoundException } from '@nestjs/common';

import { AdapterRegistry } from '../adapters/adapter.registry';
import { QuoteParams } from '../adapters/adapter.interface';
import { Token } from '../common/interfaces/token.interface';
import { Chain } from '../common/interfaces/chain.interface';
import { Route } from '../common/interfaces/route.interface';
import { TransactionData, TransactionStatusResponse } from '../common/interfaces/transaction.interface';
import { QuoteCacheService } from './quote-cache.service';

@Injectable()
export class RouterService {
  private readonly logger = new Logger(RouterService.name);

  constructor(
    private readonly registry: AdapterRegistry,
    private readonly quoteCache: QuoteCacheService,
  ) {}

  async getQuotes(params: QuoteParams): Promise<Route[]> {
    const adapters = this.registry.getAll();

    const results = await Promise.allSettled(
      adapters.map((a) => a.getQuote(params, true)),
    );

    const routes: Route[] = [];
    for (let i = 0; i < results.length; i++) {
      const result = results[i];
      if (result.status === 'fulfilled') {
        routes.push(...result.value);
      } else {
        this.logger.warn(`Adapter ${adapters[i].name} failed: ${result.reason}`);
      }
    }

    for (const route of routes) {
      this.quoteCache.store(route.routeId, params);
    }

    this.rankRoutes(routes);

    return routes;
  }

  async commitTransaction(routeId: string): Promise<TransactionData> {
    const params = this.quoteCache.retrieve(routeId);
    if (!params) {
      throw new NotFoundException('Route not found or expired. Request a new quote.');
    }

    const providerName = routeId.split(':')[0];
    const adapter = this.registry.getByName(providerName);
    if (!adapter) {
      throw new NotFoundException(`Provider "${providerName}" not found`);
    }

    return adapter.commitQuote(params);
  }

  async getStatus(depositAddress: string): Promise<TransactionStatusResponse> {
    const adapters = this.registry.getAll();

    const results = await Promise.allSettled(
      adapters.map((a) => a.getStatus({ depositAddress })),
    );

    for (const result of results) {
      if (result.status === 'fulfilled') {
        return result.value;
      }
    }

    throw new NotFoundException('No status found for the given deposit address');
  }

  async getTokens(chainId?: number): Promise<Token[]> {
    const adapters = this.registry.getAll();
    const allTokens: Token[] = [];

    const results = await Promise.allSettled(
      adapters.map((a) => a.getSupportedTokens(chainId)),
    );

    for (const result of results) {
      if (result.status === 'fulfilled') {
        allTokens.push(...result.value);
      }
    }

    return allTokens;
  }

  async getChains(): Promise<Chain[]> {
    const adapters = this.registry.getAll();
    const chainMap = new Map<number, Chain>();

    const results = await Promise.allSettled(
      adapters.map((a) => a.getSupportedChains()),
    );

    for (const result of results) {
      if (result.status === 'fulfilled') {
        for (const chain of result.value) {
          if (!chainMap.has(chain.id)) {
            chainMap.set(chain.id, chain);
          }
        }
      }
    }

    return Array.from(chainMap.values());
  }

  async getHealth(): Promise<{ providers: Record<string, boolean> }> {
    const adapters = this.registry.getAll();
    const providers: Record<string, boolean> = {};

    const results = await Promise.allSettled(
      adapters.map((a) => a.isHealthy()),
    );

    for (let i = 0; i < adapters.length; i++) {
      const result = results[i];
      providers[adapters[i].name] = result.status === 'fulfilled' && result.value;
    }

    return { providers };
  }

  private rankRoutes(routes: Route[]): void {
    routes.sort((a, b) => {
      const amountDiff = BigInt(b.toAmountMin || '0') - BigInt(a.toAmountMin || '0');
      if (amountDiff !== 0n) return amountDiff > 0n ? 1 : -1;
      return a.estimatedDurationSeconds - b.estimatedDurationSeconds;
    });

    for (const route of routes) {
      route.tags = [];
    }

    if (routes.length > 0) {
      routes[0].tags.push('BEST_PRICE');

      const fastest = routes.reduce((prev, curr) =>
        curr.estimatedDurationSeconds < prev.estimatedDurationSeconds ? curr : prev,
      );
      if (!fastest.tags.includes('BEST_PRICE')) {
        fastest.tags.push('FASTEST');
      } else {
        fastest.tags.push('FASTEST');
      }
    }
  }
}
