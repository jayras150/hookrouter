import { TokenBucketRateLimiter } from "./types";

/**
 * Token bucket in-memory rate limiter.
 * Aman untuk single-instance Docker/VPS; untuk multi-replica
 * gunakan Redis (bukan bagian dari rencana ini).
 */
class TokenBucket implements TokenBucketRateLimiter {
  private buckets = new Map<
    string,
    { tokens: number; lastRefill: number; capacity: number }
  >();

  consume(
    key: string,
    tokens: number,
    capacity: number,
    refillPerSec: number
  ) {
    const now = Date.now() / 1000;
    let bucket = this.buckets.get(key);

    if (!bucket) {
      bucket = { tokens: capacity, lastRefill: now, capacity };
      this.buckets.set(key, bucket);
    }

    const elapsed = now - bucket.lastRefill;
    bucket.tokens = Math.min(
      bucket.capacity,
      bucket.tokens + elapsed * refillPerSec
    );
    bucket.lastRefill = now;

    if (bucket.tokens < tokens) {
      const deficit = tokens - bucket.tokens;
      const retryAfter = Math.ceil(deficit / refillPerSec);
      return { limited: true, retryAfterSeconds: retryAfter };
    }

    bucket.tokens -= tokens;
    return { limited: false };
  }

  /** Hapus bucket key saat key di-revoke (opsional cleanup). */
  clear(key: string) {
    this.buckets.delete(key);
  }
}

export const rateLimiter = new TokenBucket();