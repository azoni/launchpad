import { FieldValue } from "firebase-admin/firestore";
import { PRODUCT_BY_ID } from "@/lib/catalog/products";
import { getAdminDb } from "@/lib/firebase/admin";
import { ITEM_VIEWS_DOC } from "@/lib/firebase/collections";
import { A_DAY, allow, visitorOf } from "@/lib/rateLimit";
import { within } from "@/lib/within";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Adds one to the counter of a product page. All counters live in one document. */
export async function POST(req: Request) {
  try {
    const { slug } = (await req.json()) as { slug?: unknown };
    const product = typeof slug === "string" ? PRODUCT_BY_ID.get(slug) : undefined;
    const db = getAdminDb();
    const visitor = visitorOf(req);
    // the database takes a limited number of entries a day, and the prices need some of them
    if (db && product && allow(`view:${visitor}`, 30) && allow(`view-day:${visitor}`, 300, A_DAY)) {
      await within(3_000, db.doc(ITEM_VIEWS_DOC).set({ counts: { [product.id]: FieldValue.increment(1) }, updatedAt: FieldValue.serverTimestamp() }, { merge: true }));
    }
  } catch {
    /* counting must never get in the way of a page */
  }
  return new Response(null, { status: 204 });
}
