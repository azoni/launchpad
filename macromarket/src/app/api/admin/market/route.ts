import { revalidateTag } from "next/cache";
import { guard } from "@/lib/access";
import { getAdminDb } from "@/lib/firebase/admin";
import { submitToIndexNow } from "@/lib/indexnow";
import { refresh, REFRESH_TASKS } from "@/lib/market/refresh";
import { MARKET_TAG, saveRun } from "@/lib/market/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 26;

/**
 * Looks for new prices: POST /api/admin/market?task=ads, with the admin key in the header. The
 * scheduled function asks for every task twice a day, the admin page has a button for each.
 */
export async function POST(req: Request) {
  const answer = guard(req);
  if (answer) return answer;
  const wanted = new URL(req.url).searchParams.get("task");
  const task = REFRESH_TASKS.find((t) => t === wanted);
  if (!task) return Response.json({ error: `task must be one of ${REFRESH_TASKS.join(", ")}` }, { status: 400 });

  try {
    const { pages, ...report } = await refresh(task);
    // without a database nothing was saved, so no page has anything new to show
    if (report.changed && getAdminDb()) {
      // at once: with "max" the next visitor would still get the copy of the last visit, however old
      revalidateTag(MARKET_TAG, { expire: 0 });
      await submitToIndexNow(pages);
    }
    await saveRun(task, { at: new Date().toISOString(), changed: report.changed, note: report.note, problems: report.problems });
    return Response.json({ ...report, saved: Boolean(getAdminDb()), pages: pages.length });
  } catch (error) {
    const problem = error instanceof Error ? error.message : String(error);
    console.error(`price refresh, ${task}:`, problem);
    await saveRun(task, { at: new Date().toISOString(), changed: false, note: "failed, the old prices stay", problems: [problem] });
    return Response.json({ task, changed: false, note: "failed, the old prices stay", problems: [problem] }, { status: 502 });
  }
}
