import { createHash, timingSafeEqual } from "node:crypto";
import { allow, visitorOf } from "@/lib/rateLimit";

const digest = (text: string) => createHash("sha256").update(text).digest();

/**
 * Lets the admin in, or gives back the answer for everybody else. Only the site's own admin key
 * opens these routes, and only in the Authorization header: never in an address, where logs and
 * browser histories would keep it.
 */
export function guard(req: Request): Response | null {
  const key = process.env.ADMIN_KEY;
  const given = req.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
  if (key && given && timingSafeEqual(digest(key), digest(given))) return null;
  const headers = { "Cache-Control": "no-store" };
  if (!allow(`admin:${visitorOf(req)}`, 10)) return Response.json({ error: "Too many tries. Wait a minute." }, { status: 429, headers });
  return Response.json({ error: "This needs the admin key." }, { status: 401, headers });
}
