/**
 * Pure: whether a rejected `play()` only means the play was interrupted
 * (paused or replaced before it started), as opposed to the file being
 * unplayable. Browsers report the interruption as an AbortError.
 */
export function isInterruptedPlay(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { name?: unknown }).name === "AbortError";
}
