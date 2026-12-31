import { after } from "next/server";
import { APP, report } from "@/lib/dashboard";
import { allow, visitorOf } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 26;

/** One count per visit, with the page it began on. */
export async function POST(req: Request) {
  const { page } = (await req.json().catch(() => ({}))) as { page?: unknown };
  if (typeof page === "string" && /^\/[\w\-/.]{0,200}$/.test(page) && allow(`visit:${visitorOf(req)}`, 6)) {
    // the dashboard sleeps when nobody uses it and takes a while to wake up
    after(() => report("/launchpad/view", { app: APP, page }, 22_000));
  }
  return new Response(null, { status: 204 });
}
