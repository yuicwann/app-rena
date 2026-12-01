import { MiddlewareHandler } from 'hono';
import { getClientIp } from '../shared/ip';
import { rateLimitedError } from '../shared/errors';

export interface RateLimitOptions {
  windowMs: number;
  max: number;
  keyPrefix: string;
  trustedProxyHops?: number;
  keyByUser?: boolean;
}

const MAX_TRACKED_KEYS = 5000;

export function rateLimit(options: RateLimitOptions): MiddlewareHandler {
  const {
    windowMs,
    max,
    keyPrefix,
    trustedProxyHops = 1,
    keyByUser = false,
  } = options;
  const buckets = new Map<string, number[]>();

  return async (c, next) => {
    const now = Date.now();

    if (buckets.size > MAX_TRACKED_KEYS) {
      for (const [k, timestamps] of buckets.entries()) {
        const active = timestamps.filter((t) => now - t < windowMs);
        if (active.length === 0) {
          buckets.delete(k);
        } else {
          buckets.set(k, active);
        }
      }
    }

    const auth = (c.get as (key: string) => { userId?: string } | undefined)('auth');
    const identifier =
      keyByUser && auth?.userId
        ? `user:${auth.userId}`
        : `ip:${getClientIp(c, trustedProxyHops)}`;
    const bucketKey = `${keyPrefix}:${identifier}`;

    const recent = (buckets.get(bucketKey) ?? []).filter((t) => now - t < windowMs);

    if (recent.length >= max) {
      const oldest = recent[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      c.header('Retry-After', String(retryAfterSec));
      throw rateLimitedError(
        retryAfterSec,
        'Terlalu banyak permintaan. Coba lagi sebentar lagi.'
      );
    }

    recent.push(now);
    buckets.set(bucketKey, recent);

    await next();
  };
}
