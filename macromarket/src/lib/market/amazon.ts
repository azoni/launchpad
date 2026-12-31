import { getItems } from "@/lib/amazon/client";

/**
 * Amazon prices, only ever through Amazon's own product service.
 *
 * Amazon opens that service to an account after ten sales in thirty days. Until then every
 * question is refused, this file stays empty and no page shows an Amazon price: people see "Check
 * the price on Amazon" instead. Once it opens, prices and savings appear by themselves.
 */
export interface AmazonQuote {
  cents: number;
  /** Amazon's own crossed-out price */
  list: number | null;
  /** when Amazon was asked, ISO time */
  at: string;
}

export interface AmazonSnapshot {
  fetchedAt: string;
  quotes: Record<string, AmazonQuote>;
  /** when each product number was last asked for, also those without an answer */
  asked?: Record<string, string>;
}

/** Amazon allows a price to be shown for a day. After that it counts as unknown. */
export const QUOTE_LIFE = 24 * 60 * 60 * 1000;

export function quoteOf(snapshot: AmazonSnapshot | null, asin: string | null, now: number): AmazonQuote | null {
  const quote = asin ? snapshot?.quotes[asin] : undefined;
  return quote && now - Date.parse(quote.at) < QUOTE_LIFE ? quote : null;
}

/**
 * Ask for what was asked for longest ago, ten at a time, until the time is up. No snapshot when
 * Amazon refuses; `unknown` are the numbers it answered without a price.
 */
export async function refreshAmazon(
  old: AmazonSnapshot | null,
  asins: string[],
  milliseconds: number,
): Promise<{ snapshot: AmazonSnapshot | null; asked: number; unknown: string[] }> {
  const started = Date.now();
  const quotes: Record<string, AmazonQuote> = {};
  for (const [asin, quote] of Object.entries(old?.quotes ?? {})) {
    if (started - Date.parse(quote.at) < QUOTE_LIFE) quotes[asin] = quote;
  }
  // by the time of asking and not of the last price: numbers that Amazon no longer knows would stay in front for ever
  const asked: Record<string, string> = { ...old?.asked };
  const due = [...new Set(asins)].sort((a, b) => (asked[a] ?? "").localeCompare(asked[b] ?? ""));
  let count = 0;
  const unknown: string[] = [];
  while (due.length && Date.now() - started < milliseconds) {
    const batch = due.splice(0, 10);
    const answers = await getItems(batch);
    if (!answers) break; // refused
    count += batch.length;
    const at = new Date().toISOString();
    for (const asin of batch) {
      asked[asin] = at;
      const product = answers.get(asin);
      if (product?.priceCents) quotes[asin] = { cents: product.priceCents, list: product.listPriceCents, at };
      else {
        delete quotes[asin];
        unknown.push(asin);
      }
    }
  }
  return { snapshot: count ? { fetchedAt: new Date().toISOString(), quotes, asked } : null, asked: count, unknown };
}
