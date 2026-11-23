/**
 * Ask is hidden for launch: no page links to it and the API answers 404. The
 * code stays so it can come back; set ASK_ENABLED=true on the server (and
 * re-add the view) to turn it on. Pure.
 */
export function askEnabled(env: Record<string, string | undefined>): boolean {
  return env.ASK_ENABLED === "true";
}

export const ASK_DISABLED_RESPONSE = { ok: false, error: "Ask is not available.", code: "disabled" } as const;
