import { usDay } from "@/lib/format";

/**
 * Makers' own list prices, read from the public product pages of their web shops.
 *
 * Every entry names one exact variant. The price is what the maker asks today; `was` is the higher
 * price it crosses out during its own sale.
 */
export interface ListPrice {
  /** the maker's shop, "nutricost.com" */
  host: string;
  /** page and variant in that shop */
  handle: string;
  variant: number;
  cents: number;
  was: number | null;
  soldOut: boolean;
  /** when the shop last confirmed this price, "2026-12-30" */
  checked: string;
  /** when it was last asked without an answer */
  tried?: string;
  /** the day the price last moved, as far as we have seen it */
  since?: string;
  /** servings in this pack, when the maker sells another size than the catalog describes */
  servings?: number;
  /** and what that pack is called: "10 bars" */
  pack?: string;
}

export interface ListSnapshot {
  /** the last day on which any shop answered */
  fetchedAt: string;
  prices: Record<string, ListPrice>;
}

export const shopUrl = (p: ListPrice) => `https://${p.host}/products/${p.handle}`;

interface ShopProduct {
  variants?: { id: number; price: number; compare_at_price: number | null; available: boolean }[];
}

/** Ask one shop for one product. The shop's own page data; prices come in cents. */
async function askShop(old: ListPrice, today: string): Promise<ListPrice> {
  const response = await fetch(`https://${old.host}/products/${encodeURIComponent(old.handle)}.js`, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(8_000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`answered ${response.status}`);
  const product = (await response.json()) as ShopProduct;
  const variant = product.variants?.find((v) => v.id === old.variant);
  if (!variant) throw new Error("this size is no longer listed");
  if (!(variant.price > 0)) throw new Error("no price");
  if (variant.price < old.cents / 2.5 || variant.price > old.cents * 2.5) {
    throw new Error(`price went from ${old.cents} to ${variant.price}, not believed`);
  }
  const known = { ...old };
  delete known.tried;
  const was = variant.compare_at_price && variant.compare_at_price > variant.price ? variant.compare_at_price : null;
  const same = variant.price === old.cents && was === old.was && !variant.available === old.soldOut;
  return { ...known, cents: variant.price, was, soldOut: !variant.available, checked: today, ...(same ? {} : { since: today }) };
}

/** The last time anybody asked: a price that never gets an answer must not block the queue. */
const asked = (p: ListPrice) => (p.tried && p.tried > p.checked ? p.tried : p.checked);

/**
 * Ask again for the prices that were asked for longest ago, a few at a time and one per shop at
 * once, until the time is up. What a shop does not answer keeps its last price and date.
 */
export async function refreshLists(
  old: ListSnapshot,
  today: Date,
  count: number,
  milliseconds: number,
): Promise<{ snapshot: ListSnapshot; confirmed: string[]; moved: string[]; problems: string[] }> {
  const started = Date.now();
  const day = usDay(today);
  const due = Object.entries(old.prices)
    .filter(([, p]) => asked(p) < day)
    .sort((a, b) => asked(a[1]).localeCompare(asked(b[1])) || a[0].localeCompare(b[0]))
    .slice(0, count);
  const byShop = new Map<string, typeof due>();
  for (const entry of due) byShop.set(entry[1].host, [...(byShop.get(entry[1].host) ?? []), entry]);
  const prices = { ...old.prices };
  const confirmed: string[] = [];
  const moved: string[] = [];
  const problems: string[] = [];
  await Promise.all(
    [...byShop.values()].map(async (entries) => {
      for (const [id, price] of entries) {
        // the rest of this shop comes first next time
        if (Date.now() - started > milliseconds) return;
        try {
          const now = await askShop(price, day);
          prices[id] = now;
          confirmed.push(id);
          if (now.since !== price.since) moved.push(id);
        } catch (error) {
          prices[id] = { ...price, tried: day };
          problems.push(`${id}: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
    }),
  );
  return { snapshot: { fetchedAt: confirmed.length ? day : old.fetchedAt, prices }, confirmed, moved, problems };
}
