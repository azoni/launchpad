import type { Priced } from "./prices";
import type { CategorySlug } from "./types";

/**
 * Is it a good price? A price is judged against the same kind of product, so a bar competes with
 * bars and a powder with powders. Two things measure it: what a warehouse club asks on an ordinary
 * day, and the list prices in the makers' own shops.
 */
export type Level = "great" | "good" | "usual" | "high";

export const LEVELS: Record<Level, string> = {
  great: "Great price",
  good: "Good price",
  usual: "Usual price",
  high: "High price",
};

/** What a verdict on a packaged product means. `club`: whether a club sells this kind. */
export const levelText = (level: Level, club: boolean) =>
  ({
    great: club ? "as cheap as at Costco or Sam's Club" : "among the cheapest tenth",
    good: "cheaper than three out of four",
    usual: "about what these cost",
    high: "more expensive than most",
  })[level];

/** up to which share of the sorted prices a level goes; "great" only counts where no club sells it */
const SHARE = { great: 0.1, good: 0.25, usual: 0.7 };

/** Fewer prices than this say nothing about a kind of product. */
export const MIN_PRICES = 6;

export interface Yardstick {
  category: CategorySlug;
  /** list prices per 10 g of protein in cents, cheapest first */
  prices: number[];
  /** whether the limit for a great price is what a club asks */
  club: boolean;
  /** highest price that still counts as great, good, usual */
  great: number;
  good: number;
  usual: number;
}

/** The price below which this share of a sorted list lies: 0.5 is the middle. */
export function quantile(sorted: number[], share: number): number {
  const at = (sorted.length - 1) * share;
  const low = Math.floor(at);
  return sorted[low] + (sorted[Math.min(low + 1, sorted.length - 1)] - sorted[low]) * (at - low);
}

/** What 10 g of protein cost from the middle product of a kind: half of them ask less. In cents. */
export const typical = (y: Pick<Yardstick, "prices">) => quantile(y.prices, 0.5);

/** `club` is what a club asks for 10 g of protein on an ordinary day, or null. */
export function yardstickOf(category: CategorySlug, items: Priced[], club: number | null): Yardstick | null {
  const prices = items
    .filter((i) => i.category === category && i.price?.kind === "maker")
    .map((i) => i.price!.per10)
    .sort((a, b) => a - b);
  if (prices.length < MIN_PRICES) return null;
  const good = quantile(prices, SHARE.good);
  return {
    category,
    prices,
    club: club != null,
    great: Math.min(club ?? quantile(prices, SHARE.great), good),
    good,
    usual: quantile(prices, SHARE.usual),
  };
}

export function judge(per10: number, y: Pick<Yardstick, "great" | "good" | "usual">): Level {
  // a price that prints the same as the limit gets the better word
  const p = Math.round(per10);
  if (p <= Math.round(y.great)) return "great";
  if (p <= Math.round(y.good)) return "good";
  return p <= Math.round(y.usual) ? "usual" : "high";
}

/**
 * Plain food is judged against itself: what it usually costs in the US and what stores ask in this
 * week's ads. All in cents for the same amount.
 */
export function judgeFood(cents: number, average: number | null, ad: number | null): Level {
  if (ad && cents <= ad * 1.05) return "great";
  if (average) {
    if (cents <= average * 0.88) return "good";
    return cents <= average * 1.12 ? "usual" : "high";
  }
  if (!ad) return "usual";
  // only the ad price is known: a price outside the ads is normally a third to a half higher
  if (cents <= ad * 1.2) return "good";
  return cents <= ad * 1.6 ? "usual" : "high";
}
