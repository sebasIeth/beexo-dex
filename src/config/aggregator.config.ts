import { registerAs } from '@nestjs/config';

export default registerAs('aggregator', () => ({
  integratorFeeBps: parseInt(process.env.AGGREGATOR_FEE_BPS ?? '0', 10),
  quoteTtlSeconds: parseInt(process.env.AGGREGATOR_QUOTE_TTL_SECONDS ?? '60', 10),
  adapterTimeoutMs: parseInt(process.env.AGGREGATOR_ADAPTER_TIMEOUT_MS ?? '15000', 10),
  tokenCacheTtlMs: parseInt(process.env.AGGREGATOR_TOKEN_CACHE_TTL_MS ?? '300000', 10),
}));
