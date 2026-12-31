import { FieldValue } from "firebase-admin/firestore";
import type { ClickSource } from "@/components/BuyButton";
import { PRODUCT_BY_ID } from "@/lib/catalog/products";
import { getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { A_DAY, allow, visitorOf } from "@/lib/rateLimit";
import { within } from "@/lib/within";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SOURCES: ClickSource[] = ["detail", "category", "compare", "collection", "deals", "week", "products", "guide", "coach", "home", "checker"];

/** Counts a click on a link to Amazon: which product and from which kind of page, nothing about the visitor. */
export async function POST(req: Request) {
  try {
    const { slug, source, store } = (await req.json()) as { slug?: unknown; source?: unknown; store?: unknown };
    const product = typeof slug === "string" ? PRODUCT_BY_ID.get(slug) : undefined;
    const from = SOURCES.find((s) => s === source);
    const db = getAdminDb();
    const visitor = visitorOf(req);
    if (db && product && from && allow(`click:${visitor}`, 20) && allow(`click-day:${visitor}`, 200, A_DAY)) {
      await within(3_000, db.collection(COLLECTIONS.affiliateClicks).add({ slug: product.id, asin: product.asin, source: from, store: store === "wholefoods" ? "wholefoods" : "amazon", ts: FieldValue.serverTimestamp() }));
    }
  } catch {
    /* counting must never get in the way of a click */
  }
  return new Response(null, { status: 204 });
}
