import { cache } from "react";
import { FOODS, FOOD_OF_PRODUCT, type Food } from "@/lib/market/foods";
import { getMarket, type Market } from "@/lib/market/store";
import { CATEGORIES } from "./categories";
import { clubPrice } from "./clubs";
import { byPrice, isRecent, priceProduct, type Priced } from "./prices";
import { PRODUCTS } from "./products";
import type { CategorySlug } from "./types";
import { MIN_PRICES, yardstickOf, type Yardstick } from "./yardstick";

/** Everything a page needs to know about products and prices, worked out once per request. */
export interface Shop {
  market: Market;
  /** every product that is still made, cheapest protein first */
  items: Priced[];
  /** every product, also those no longer made */
  byId: Map<string, Priced>;
  yardsticks: Partial<Record<CategorySlug, Yardstick>>;
}

/**
 * Aisles in which so many makers' shops fell silent that too few prices are left to judge one by.
 * Their last known prices stay, each with the day it was checked, until enough shops answer again.
 */
function silentAisles(market: Market): Set<CategorySlug> {
  const silent = new Set<CategorySlug>();
  for (const { slug } of CATEGORIES) {
    const known = PRODUCTS.filter((p) => p.category === slug && !p.gone && !(p.id in FOOD_OF_PRODUCT)).flatMap((p) => market.lists.prices[p.id] ?? []);
    if (known.length >= MIN_PRICES && known.filter((price) => isRecent(price, market)).length < MIN_PRICES) silent.add(slug);
  }
  return silent;
}

export function buildShop(market: Market, now: number): Shop {
  const silent = silentAisles(market);
  const all = PRODUCTS.map((p) => priceProduct(p, market, now, silent.has(p.category))).sort(byPrice);
  const items = all.filter((p) => !p.gone);
  const yardsticks: Shop["yardsticks"] = {};
  for (const { slug } of CATEGORIES) {
    const y = yardstickOf(slug, items, clubPrice(slug, null)?.per10 ?? null);
    if (y) yardsticks[slug] = y;
  }
  return { market, items, byId: new Map(all.map((i) => [i.id, i])), yardsticks };
}

export const getShop = cache(async (): Promise<Shop> => buildShop(await getMarket(), Date.now()));

/** The product page item of a plain food. */
export function itemOfFood(shop: Shop, food: Food): Priced {
  const id = Object.keys(food.catalog ?? {})[0] ?? food.id;
  return shop.byId.get(id)!;
}

export interface AdLine {
  food: Food;
  item: Priced;
}

const byAd = (a: AdLine, b: AdLine) => a.item.ad!.per10 - b.item.ad!.per10;

/** This week's supermarket ads, cheapest protein first. Empty while the next survey is not out yet. */
export function adsOf(shop: Shop): AdLine[] {
  return FOODS.map((food) => ({ food, item: itemOfFood(shop, food) }))
    .filter(({ item }) => item.ad)
    .sort(byAd);
}

/**
 * This week's ads or, until the next survey is out, the last ones: then `running` is false and the
 * words around them have to say so. No lines at all when nothing recent is known.
 */
export function weekOf(shop: Shop): { running: boolean; lines: AdLine[] } {
  const now = adsOf(shop);
  if (now.length > 2) return { running: true, lines: now };
  const last = FOODS.map((food) => ({ food, item: itemOfFood(shop, food) }))
    .flatMap(({ food, item }) => (item.lastAd ? [{ food, item: { ...item, ad: item.lastAd } }] : []))
    .sort(byAd);
  return { running: false, lines: last };
}

/** Every plain food at its US average price, cheapest protein first; without flour and pasta, which are mostly starch. */
export const averagesOf = (shop: Shop): Priced[] =>
  FOODS.filter((f) => !f.grain)
    .map((food) => itemOfFood(shop, food))
    .filter((i) => i.price?.kind === "average")
    .sort(byPrice);

/** Two everyday prices that everything else is measured against. */
export function anchors(shop: Shop) {
  const breast = shop.byId.get("chicken-breast-boneless-skinless")!;
  const eggs = shop.byId.get("large-eggs-dozen")!;
  const beef = shop.byId.get("ground-beef")!;
  return { breast, eggs, beef };
}

export const isPlainFood = (id: string) => id in FOOD_OF_PRODUCT;
