import { guard } from "@/lib/access";
import { overview } from "@/lib/admin/overview";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 26;

/** Everything the admin page shows. */
export async function GET(req: Request) {
  const answer = guard(req);
  if (answer) return answer;
  return Response.json(await overview(), { headers: { "Cache-Control": "no-store" } });
}
