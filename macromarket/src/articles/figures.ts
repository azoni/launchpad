import { amazonLink } from "@/lib/catalog/order";
import { clubSales } from "@/lib/catalog/clubs";
import { dayData } from "@/lib/catalog/day";
import type { Portion } from "@/lib/catalog/portions";
import { perOne, type Priced } from "@/lib/catalog/prices";
import { kcalPer10 } from "@/lib/catalog/products";
import { itemOfFood, weekOf, type Shop } from "@/lib/catalog/shop";
import type { CategorySlug } from "@/lib/catalog/types";
import { perUnit, said } from "@/lib/catalog/words";
import { quantile } from "@/lib/catalog/yardstick";
import { unitPrice } from "@/lib/format";
import { monthIndex } from "@/lib/market/bls";
import { caloriesIn, FOOD_BY_ID, FOODS, proteinIn } from "@/lib/market/foods";

/** Figures the guides have in common, always from the current prices. */

export type PowderKind = "whey" | "isolate" | "clear" | "casein" | "pea" | "soy" | "seed" | "blend";

/** What a powder is made of, by the name on the tub. */
export function powderKind(item: Priced): PowderKind | null {
  const name = `${item.brand} ${item.name}`;
  if (item.category === "whey-protein") {
    if (/casein/i.test(name)) return "casein";
    if (/clear|seeq/i.test(name)) return "clear";
    return /isolate/i.test(name) ? "isolate" : "whey";
  }
  if (item.category !== "plant-protein") return null;
  if (/pea protein/i.test(name)) return "pea";
  if (/soy/i.test(name)) return "soy";
  return /hemp|pumpkin/i.test(name) ? "seed" : "blend";
}

/** Products with a maker's list price, cheapest protein first. */
export const listed = (shop: Shop, pick: (i: Priced) => boolean) => shop.items.filter((i) => i.price?.kind === "maker" && pick(i));

/**
 * What a guide offers to order: on Amazon under a checked address, cheapest protein first at the
 * makers' list prices, and only one of each brand, aisle or kind.
 */
export function toOrder(shop: Shop, count: number, pick: (i: Priced) => boolean, one: (i: Priced) => string | null = (i) => i.brand): Priced[] {
  const seen = new Set<string | null>();
  return listed(shop, (i) => Boolean(amazonLink(i)?.exact) && pick(i))
    .filter((i) => !seen.has(one(i)) && seen.add(one(i)))
    .slice(0, count);
}

export const isPowder = (i: Priced) => i.category === "whey-protein" || i.category === "plant-protein";

/** The price of 10 g in the middle of a list: half of the products cost less. In cents. */
export const middle = (items: Priced[]) => quantile(items.map((i) => i.price!.per10).sort((a, b) => a - b), 0.5);

export const middleOf = (shop: Shop, category: CategorySlug) => quantile(shop.yardsticks[category]!.prices, 0.5);

/** What so many grams cost at a price for 10 g. */
export const costs = (grams: number, per10: number) => unitPrice((grams * per10) / 10);

/** Grams of protein a dollar buys. */
export const perDollar = (per10: number) => Math.round(1000 / per10);

/** "2.3 times as much as", "18% less than", "about the same as" */
export function against(a: number, b: number): string {
  const ratio = a / b;
  if (Math.abs(ratio - 1) < 0.025) return "about the same as";
  if (ratio >= 1.95) return `${Math.round(ratio * 10) / 10} times as much as`;
  return `${Math.round(Math.abs(ratio - 1) * 100)}% ${ratio > 1 ? "more" : "less"} than`;
}

/** The plain foods of a list with their usual price, by id of the food: "eggs", "chicken-breast". */
export const usual = (shop: Shop, foodId: string) => itemOfFood(shop, FOOD_BY_ID[foodId]).price!.per10;

/** The cheapest club sale of one kind that is running today. */
export const saleOf = (category: CategorySlug) => clubSales().find((s) => s.category === category) ?? null;

/** Cents for 10 g of protein from one food in a month that has passed, "2026-01". */
export function per10In(shop: Shop, foodId: string, month: string): number {
  const food = FOOD_BY_ID[foodId];
  const series = shop.market.bls.series[food.series!];
  const price = series.prices[monthIndex(month) - monthIndex(series.first)];
  if (price == null) throw new Error(`no price for ${foodId} in ${month}`);
  return (price * 1000) / proteinIn(food);
}

/** Portions with their protein and price, by id. */
export function portionsOf(shop: Shop): Record<string, Portion> {
  return Object.fromEntries(dayData(shop).portions.map((p) => [p.id, p]));
}

/** "2 large eggs", "1½ cups", "8 oz, weighed raw": so many portions, counted together. */
export function amountText(p: Portion, n: number): string {
  const [, size, unit] = p.portion.match(/^([\d/]+) (.+)$/)!;
  const [a, b = 1] = size.split("/").map(Number);
  const total = (a / b) * n;
  const part = { 0.25: "¼", 0.5: "½", 0.75: "¾" }[total % 1] ?? "";
  return `${Math.floor(total) || ""}${part} ${total > 1 ? unit.replace(/^(large egg|cup|scoop|bar|bottle)\b/, "$1s") : unit}`;
}

const MADE: Record<string, CategorySlug> = { whey: "whey-protein", plant: "plant-protein", bar: "protein-bars", shake: "rtd-shakes" };

/** Calories that come with 10 g of protein from a portion; for packaged kinds the middle of all products. */
export function calories(shop: Shop, portionId: string): number {
  const kind = MADE[portionId];
  if (!kind) return foodLine(shop, portionId)!.kcal;
  const all = shop.items.flatMap((i) => (i.category === kind ? (kcalPer10(i) ?? []) : []));
  return quantile(all.sort((a, b) => a - b), 0.5);
}

/** Protein and price of several portions together. */
export function plate(portions: Record<string, Portion>, parts: Record<string, number>) {
  const all = Object.entries(parts).map(([id, n]) => ({ protein: portions[id].protein * n, cents: portions[id].cents * n }));
  return { protein: all.reduce((a, p) => a + p.protein, 0), cents: all.reduce((a, p) => a + p.cents, 0) };
}

export interface FoodLine {
  id: string;
  name: string;
  /** the name in a sentence: "boneless chicken breast" */
  said: string;
  href: string;
  /** "$2.30 a dozen" */
  price: string;
  per10: number;
  /** calories that come with 10 g of protein */
  kcal: number;
}

/** A plain food with its usual price, or with the one in the ads: this week's, or the last ones until the next are out. */
export function foodLine(shop: Shop, foodId: string, week = false): FoodLine | null {
  const food = FOOD_BY_ID[foodId];
  const item = itemOfFood(shop, food);
  const price = week ? weekOf(shop).lines.find((l) => l.food.id === foodId)?.item.ad : item.price;
  if (!price) return null;
  return {
    id: food.id,
    name: food.name,
    said: said(item),
    href: `/food/${item.id}`,
    price: perUnit(perOne(price), food.unit),
    per10: price.per10,
    kcal: (caloriesIn(food) / proteinIn(food)) * 10,
  };
}

/** Plain foods without the starchy ones, cheapest protein first. `average`: only those with a US average. */
export const foodLines = (shop: Shop, { week = false, average = false } = {}): FoodLine[] =>
  FOODS.filter((f) => !f.grain && (!average || f.series))
    .flatMap((f) => foodLine(shop, f.id, week) ?? [])
    .sort((a, b) => a.per10 - b.per10);

/** "beans, milk and eggs" */
export const listOf = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);
