import { grams, unitPrice } from "@/lib/format";
import { amazonLink } from "./order";
import type { Priced } from "./prices";
import { kcalPer10 } from "./products";
import type { Shop } from "./shop";
import type { CategorySlug, DietTag } from "./types";
import { levelOf, packSize, payAtMost, priceNote, priceText, shortName } from "./words";
import type { Level } from "./yardstick";

/** One line of a product table: everything already in words, small enough to send to the browser. */
export interface Row {
  id: string;
  name: string;
  size: string | null;
  category: CategorySlug;
  diet: DietTag[];
  protein: number;
  proteinText: string;
  serving: string;
  /** calories that come with 10 g of protein */
  kcal: number | null;
  price: string | null;
  priceNote: string | null;
  /** both in one phrase */
  priceText: string | null;
  /** cents for 10 g of protein */
  per10: number | null;
  /** without a price: the most it should cost */
  most: { text: string; deal: boolean } | null;
  level: Level | null;
  soldAt: string | null;
  /** its number on Amazon, when that page was checked against the product */
  asin: string | null;
  /** without a number: what to search for there */
  find: string | null;
}

export function rowOf(item: Priced, shop: Shop): Row {
  const { price } = item;
  const limit = price ? null : payAtMost(item, shop);
  const kcal = kcalPer10(item);
  const link = amazonLink(item);
  return {
    id: item.id,
    name: shortName(item),
    size: packSize(item),
    category: item.category,
    diet: item.diet,
    protein: item.protein,
    proteinText: grams(item.protein),
    serving: item.serving.replace(/\s*\([^)]*\)$/, "").replace(", without bone", ""),
    kcal: kcal == null ? null : Math.round(kcal),
    price: price ? unitPrice(price.cents) : null,
    priceNote: price ? priceNote(price, item) : null,
    priceText: price ? priceText(price, item) : null,
    per10: price ? Math.round(price.per10 * 10) / 10 : null,
    most: limit && { text: limit.text, deal: limit.store != null },
    level: levelOf(item, shop),
    soldAt: item.soldAt ?? null,
    asin: link?.exact ? item.asin : null,
    find: link?.words ?? null,
  };
}
