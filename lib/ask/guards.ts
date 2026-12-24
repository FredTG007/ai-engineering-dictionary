import { DailyCap, dailyCapFromEnv } from "./dailyCap";
import { IP_RATE_LIMIT, IP_RATE_WINDOW_MS } from "./limits";
import { SlidingWindowLimiter } from "./slidingWindow";

/** The server-side limits a question must pass before it reaches the model. */
export interface AskGuards {
  /** Per address: a few questions per quarter hour. */
  ipLimiter: SlidingWindowLimiter;
  /** Whole site: a ceiling on model calls per UTC day. */
  dailyCap: DailyCap;
}

export function createAskGuards(env: Record<string, string | undefined>): AskGuards {
  return {
    ipLimiter: new SlidingWindowLimiter({ limit: IP_RATE_LIMIT, windowMs: IP_RATE_WINDOW_MS }),
    dailyCap: new DailyCap(dailyCapFromEnv(env)),
  };
}

let processGuards: AskGuards | null = null;

/** The guards shared by every request this process serves, created on first use. */
export function sharedAskGuards(): AskGuards {
  processGuards ??= createAskGuards(process.env);
  return processGuards;
}
