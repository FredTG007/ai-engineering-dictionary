import { DEFAULT_DAILY_REQUEST_CAP } from "./limits";
import type { LimitDecision } from "./slidingWindow";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Pure: the site-wide daily cap from ASK_DAILY_LIMIT. A whole number of zero
 * or more is used as given (0 refuses every question); anything else, or no
 * value, falls back to the default so a typo cannot lift the cap.
 */
export function dailyCapFromEnv(env: Record<string, string | undefined>): number {
  const raw = env.ASK_DAILY_LIMIT?.trim();
  if (!raw || !/^\d+$/.test(raw)) return DEFAULT_DAILY_REQUEST_CAP;
  return Number(raw);
}

/**
 * Caps how many questions the whole site sends to the model per UTC day, so a
 * busy day cannot run up the bill. State lives in this process's memory; see
 * internal/Ask-deploy.md for what that means on serverless.
 */
export class DailyCap {
  private day = "";
  private count = 0;

  constructor(private readonly limit: number) {}

  /** Counts one question at time `now` (epoch ms) if the day's cap allows it. */
  consume(now: number): LimitDecision {
    const today = new Date(now).toISOString().slice(0, 10);
    if (today !== this.day) {
      this.day = today;
      this.count = 0;
    }
    if (this.count >= this.limit) {
      return { allowed: false, remaining: 0, retryAfterSeconds: secondsUntilNextUtcDay(now) };
    }
    this.count += 1;
    return { allowed: true, remaining: this.limit - this.count, retryAfterSeconds: 0 };
  }
}

function secondsUntilNextUtcDay(now: number): number {
  return Math.max(1, Math.ceil((DAY_MS - (now % DAY_MS)) / 1000));
}
