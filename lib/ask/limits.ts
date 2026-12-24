export const MAX_QUESTION_CHARS = 280;
export const MAX_HITS = 6;
export const MIN_HITS = 1;
export const DAILY_QUESTION_LIMIT = 10;
export const PASSAGE_WORDS = 220;
export const GEMINI_MODEL = "gemini-3.5-flash-lite";
/** Per-IP sliding window: this many questions in any window. */
export const IP_RATE_LIMIT = 10;
export const IP_RATE_WINDOW_MS = 15 * 60 * 1000;
/** Site-wide model calls per UTC day unless ASK_DAILY_LIMIT says otherwise. */
export const DEFAULT_DAILY_REQUEST_CAP = 200;
