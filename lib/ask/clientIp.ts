type Headers = Record<string, string | string[] | undefined>;

/** Every caller without a usable address shares this one bucket, so a missing header never means no limit. */
export const UNKNOWN_CLIENT = "unknown";

/**
 * Pure: the address to rate-limit a request by. Vercel sets x-real-ip and
 * x-vercel-forwarded-for itself and overwrites what a client sends, so they
 * come first. Elsewhere the first x-forwarded-for hop, then the socket's peer.
 */
export function clientIp(headers: Headers, remoteAddress?: string): string {
  const candidates = [first(headers["x-real-ip"]), first(headers["x-vercel-forwarded-for"]), first(headers["x-forwarded-for"]), remoteAddress];
  for (const candidate of candidates) {
    const ip = candidate?.split(",")[0].trim();
    if (ip) return ip.toLowerCase();
  }
  return UNKNOWN_CLIENT;
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
