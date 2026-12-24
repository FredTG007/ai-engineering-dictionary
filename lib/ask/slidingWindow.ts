export interface SlidingWindowOptions {
  /** Requests allowed per key inside any window. */
  limit: number;
  windowMs: number;
  /** Most keys remembered at once, so a flood of addresses cannot grow memory without bound. */
  maxKeys?: number;
}

export interface LimitDecision {
  allowed: boolean;
  remaining: number;
  /** Whole seconds until another request would be allowed; 0 when this one was. */
  retryAfterSeconds: number;
}

const DEFAULT_MAX_KEYS = 5000;

/**
 * A sliding-window log limiter: each key may make `limit` requests in any
 * `windowMs` span. It remembers the time of every allowed request, so there is
 * no burst at a window edge. State lives in this process's memory; see
 * internal/Ask-deploy.md for what that means on serverless.
 */
export class SlidingWindowLimiter {
  private readonly hits = new Map<string, number[]>();
  private readonly limit: number;
  private readonly windowMs: number;
  private readonly maxKeys: number;

  constructor({ limit, windowMs, maxKeys = DEFAULT_MAX_KEYS }: SlidingWindowOptions) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.maxKeys = maxKeys;
  }

  /** Counts one request for `key` at time `now` (epoch ms) if it is allowed. Refused requests are not counted. */
  consume(key: string, now: number): LimitDecision {
    const recent = (this.hits.get(key) ?? []).filter((time) => now - time < this.windowMs);
    if (recent.length >= this.limit) {
      this.remember(key, recent);
      const freesAt = recent[recent.length - this.limit] + this.windowMs;
      return { allowed: false, remaining: 0, retryAfterSeconds: Math.max(1, Math.ceil((freesAt - now) / 1000)) };
    }
    recent.push(now);
    this.remember(key, recent);
    this.evict(now);
    return { allowed: true, remaining: this.limit - recent.length, retryAfterSeconds: 0 };
  }

  /** How many keys are being tracked. */
  get size(): number {
    return this.hits.size;
  }

  /** Re-inserts the key so the map's order runs from least to most recently seen. */
  private remember(key: string, times: number[]): void {
    this.hits.delete(key);
    this.hits.set(key, times);
  }

  /** Over capacity: forget keys whose requests have all aged out, then the least recently seen. */
  private evict(now: number): void {
    if (this.hits.size <= this.maxKeys) return;
    for (const [key, times] of this.hits) {
      if (now - times[times.length - 1] >= this.windowMs) this.hits.delete(key);
    }
    for (const key of this.hits.keys()) {
      if (this.hits.size <= this.maxKeys) return;
      this.hits.delete(key);
    }
  }
}
