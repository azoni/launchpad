/**
 * In-memory sliding-window rate limiter (per warm serverless instance). Cheap and
 * dependency-free — good enough to stop one client hammering an endpoint. For a hard
 * cross-instance ceiling, pair it with the Firestore daily cap in the coach route.
 */
const buckets = new Map<string, { times: number[]; over: number }>();
let lastSweep = 0;

export const A_DAY = 24 * 60 * 60 * 1000;

/** Returns true if the call is ALLOWED, false if it should be blocked. */
export function allow(key: string, max: number, windowMs = 60_000): boolean {
  const now = Date.now();

  // Periodic cleanup so the map can't grow unbounded. Every bucket has a window of its own.
  if (now - lastSweep > 60_000) {
    for (const [k, b] of buckets) if (b.over <= now) buckets.delete(k);
    lastSweep = now;
  }

  const times = (buckets.get(key)?.times ?? []).filter((t) => now - t < windowMs);
  const free = times.length < max;
  if (free) times.push(now);
  buckets.set(key, { times, over: (times.at(-1) ?? now) + windowMs });
  return free;
}

/** Who is asking, as far as the server can tell. */
export const visitorOf = (req: Request): string =>
  req.headers.get("x-nf-client-connection-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
