import { createHash } from "node:crypto";

type MemoryEntry = { count: number; resetAt: number };

// `storeBackoffMs` (optional) skips the shared store for that long after it fails,
// so a Redis outage costs one slow request per window instead of one per request.
// `failOpenWhenFull` (optional) admits new addresses once the local table is full instead of
// rejecting them, so a flood of distinct addresses cannot lock out genuine low-risk traffic.
export type RateLimitPolicy = { scope: string; windowMs: number; maxRequests: number; storeBackoffMs?: number; failOpenWhenFull?: boolean };

// One bounded table per scope, so a flood against one endpoint can never fill
// the table and lock visitors out of another.
const memoryStores = new Map<string, Map<string, MemoryEntry>>();
const storeBackoffUntil = new Map<string, number>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;
const MAX_MEMORY_KEYS = 5000;
export const RATE_LIMIT_RETRY_SECONDS = WINDOW_MS / 1000;
const CONTACT_POLICY: RateLimitPolicy = { scope: "contact", windowMs: WINDOW_MS, maxRequests: MAX_REQUESTS };

function memoryRateLimit(key: string, policy: RateLimitPolicy) {
  let requests = memoryStores.get(policy.scope);
  if (!requests) {
    requests = new Map<string, MemoryEntry>();
    memoryStores.set(policy.scope, requests);
  }
  const now = Date.now();
  if (requests.size > 500) {
    for (const [storedKey, entry] of requests) {
      if (entry.resetAt <= now) requests.delete(storedKey);
    }
  }

  const current = requests.get(key);
  if (!current || current.resetAt <= now) {
    if (!current && requests.size >= MAX_MEMORY_KEYS) return Boolean(policy.failOpenWhenFull);
    requests.set(key, { count: 1, resetAt: now + policy.windowMs });
    return true;
  }

  current.count += 1;
  return current.count <= policy.maxRequests;
}

// Atomic transaction: increment and first-request expiry cannot interleave.
async function upstashRateLimit(key: string, url: string, token: string, policy: RateLimitPolicy) {
  const redisKey = `${policy.scope}-rate:${key}`;
  const response = await fetch(`${url.replace(/\/$/, "")}/multi-exec`, {
    method: "POST",
    // The bearer token must never be replayed to a redirect target.
    redirect: "error",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      ["INCR", redisKey],
      ["PEXPIRE", redisKey, policy.windowMs, "NX"],
    ]),
    signal: AbortSignal.timeout(3_000),
    cache: "no-store",
  });

  if (!response.ok) throw new Error(`rate-limit-store-${response.status}`);
  const result: unknown = await response.json();
  if (!Array.isArray(result) || result.length !== 2
    || !result.every((entry: unknown) => entry !== null && typeof entry === "object" && !("error" in entry))) {
    throw new Error("rate-limit-store-invalid-response");
  }
  const count: unknown = result[0]?.result;
  const expiry: unknown = result[1]?.result;
  if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 1 || (expiry !== 0 && expiry !== 1)) {
    throw new Error("rate-limit-store-invalid-response");
  }
  return count <= policy.maxRequests;
}

let warnedMissingConfig = false;

function isProduction() {
  return process.env.VERCEL_ENV === "production"
    || (!process.env.VERCEL_ENV && process.env.NODE_ENV === "production");
}

/** Expands an IPv6 address into its eight hextets, or returns null when it is not valid IPv6. */
function ipv6Hextets(address: string): number[] | null {
  const [head, tail, ...rest] = address.split("::");
  if (rest.length) return null;
  const parse = (part: string | undefined) => (part ? part.split(":") : []);
  const left = parse(head);
  const right = parse(tail);
  const missing = 8 - left.length - right.length;
  if (tail === undefined ? missing !== 0 : missing < 1) return null;
  const groups = [...left, ...Array<string>(tail === undefined ? 0 : missing).fill("0"), ...right];
  if (!groups.every((group) => /^[0-9a-f]{1,4}$/i.test(group))) return null;
  return groups.map((group) => Number.parseInt(group, 16));
}

/**
 * The identity a client is limited by. One IPv6 subscriber usually controls a whole /64, so
 * every address inside it shares a budget; IPv4-mapped IPv6 counts as the plain IPv4 address.
 */
export function rateLimitSubject(clientIp: string) {
  const address = clientIp.trim().replace(/^\[|\]$/g, "").split("%")[0];
  const mapped = address.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i);
  if (mapped) return mapped[1];
  if (!address.includes(":")) return address;
  const hextets = ipv6Hextets(address);
  if (!hextets) return address.toLowerCase();
  // ::ffff:c000:201 is the hexadecimal spelling of the IPv4-mapped ::ffff:192.0.2.1.
  if (hextets.slice(0, 5).every((value) => value === 0) && hextets[5] === 0xffff) {
    return [hextets[6] >> 8, hextets[6] & 0xff, hextets[7] >> 8, hextets[7] & 0xff].join(".");
  }
  return `${hextets.slice(0, 4).map((value) => value.toString(16)).join(":")}::/64`;
}

export async function withinRateLimit(clientIp: string, policy: RateLimitPolicy = CONTACT_POLICY) {
  // Keep raw visitor addresses out of both Redis and the bounded local store.
  // The scope keeps each endpoint's budget separate in both stores.
  const key = createHash("sha256").update(rateLimitSubject(clientIp)).digest("hex");
  const memoryKey = `${policy.scope}:${key}`;
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (!url || !token) {
    // The per-instance memory fallback stays available for local development, but
    // on serverless production it multiplies the limit by instance count — say so.
    if (isProduction() && !warnedMissingConfig) {
      warnedMissingConfig = true;
      console.error(
        `${policy.scope} rate limiting is running on the per-instance fallback: `
        + "UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN are not configured.",
      );
    }
    return memoryRateLimit(memoryKey, policy);
  }

  if ((storeBackoffUntil.get(policy.scope) ?? 0) > Date.now()) return memoryRateLimit(memoryKey, policy);

  try {
    const endpoint = new URL(url);
    if (endpoint.protocol !== "https:" || endpoint.username || endpoint.password
      || endpoint.search || endpoint.hash || endpoint.pathname !== "/") {
      throw new Error("rate-limit-store-invalid-url");
    }
    return await upstashRateLimit(key, url, token, policy);
  } catch {
    if (policy.storeBackoffMs) storeBackoffUntil.set(policy.scope, Date.now() + policy.storeBackoffMs);
    // Log the failure class only; never surface store details to the client.
    console.error(
      `Shared ${policy.scope} rate limit unavailable; using per-instance fallback:`,
      "Store request failed or returned an invalid result.",
    );
    return memoryRateLimit(memoryKey, policy);
  }
}
