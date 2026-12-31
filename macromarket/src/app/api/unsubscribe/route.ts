import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { allow, visitorOf } from "@/lib/rateLimit";
import { within } from "@/lib/within";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ADDRESS = /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/;

/**
 * Takes an address off the list of an earlier newsletter. The answer is the same whether the
 * address was on it or not, so that nobody can find out who was.
 */
export async function POST(req: Request) {
  if (!allow(`unsubscribe:${visitorOf(req)}`, 5)) return Response.json({ error: "Too many tries. Wait a minute." }, { status: 429 });
  const body = (await req.json().catch(() => null)) as { email?: unknown } | null;
  const email = String(body?.email ?? "").trim().toLowerCase();
  if (!ADDRESS.test(email) || email.length > 200) return Response.json({ error: "This is not an e-mail address." }, { status: 400 });

  const db = getAdminDb();
  if (!db) return Response.json({ error: "This does not work at the moment." }, { status: 503 });
  try {
    const entry = db.collection(COLLECTIONS.subscribers).doc(email);
    if ((await within(5_000, entry.get())).exists) await within(5_000, entry.update({ status: "unsubscribed", unsubscribedAt: FieldValue.serverTimestamp() }));
    return Response.json({ ok: true });
  } catch (error) {
    console.error("unsubscribe:", error);
    return Response.json({ error: "This does not work at the moment." }, { status: 500 });
  }
}
