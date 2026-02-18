import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';

import aggregatorConfig from '../config/aggregator.config';
import { QuoteParams } from '../adapters/adapter.interface';

interface CacheEntry {
  params: QuoteParams;
  createdAt: number;
}

@Injectable()
export class QuoteCacheService implements OnModuleDestroy {
  private readonly cache = new Map<string, CacheEntry>();
  private readonly cleanupTimer: ReturnType<typeof setInterval>;

  constructor(
    @Inject(aggregatorConfig.KEY)
    private readonly config: ConfigType<typeof aggregatorConfig>,
  ) {
    this.cleanupTimer = setInterval(() => this.evictExpired(), this.config.quoteTtlSeconds * 1000);
  }

  onModuleDestroy(): void {
    clearInterval(this.cleanupTimer);
  }

  store(routeId: string, params: QuoteParams): void {
    this.cache.set(routeId, { params, createdAt: Date.now() });
  }

  retrieve(routeId: string): QuoteParams | undefined {
    const entry = this.cache.get(routeId);
    if (!entry) return undefined;

    const age = Date.now() - entry.createdAt;
    if (age > this.config.quoteTtlSeconds * 1000) {
      this.cache.delete(routeId);
      return undefined;
    }

    return entry.params;
  }

  private evictExpired(): void {
    const now = Date.now();
    const ttlMs = this.config.quoteTtlSeconds * 1000;
    for (const [key, entry] of this.cache) {
      if (now - entry.createdAt > ttlMs) {
        this.cache.delete(key);
      }
    }
  }
}
