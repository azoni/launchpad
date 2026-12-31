import { grams, shortDay, unitPrice } from "@/lib/format";
import { CATEGORIES, CATEGORY } from "./categories";
import type { Priced } from "./prices";
import { fullName, kcalPer10 } from "./products";
import type { Shop } from "./shop";
import type { CategorySlug, DietTag } from "./types";
import { levelOf, packSize, payAtMost, priceText } from "./words";

/** What the shopping helper may ask for. */
export interface Wish {
  words?: string;
  aisle?: CategorySlug;
  diet?: DietTag;
  /** cents for 10 g of protein */
  most?: number;
  /** only what keeps without a fridge */
  keeps?: boolean;
  /** only what needs no cooking and no mixing */
  ready?: boolean;
  /** only what supermarkets advertise this week */
  week?: boolean;
  count?: number;
}

/** Aisles whose products keep in a bag or a drawer until they are opened. */
const KEEPS: CategorySlug[] = [
  "whey-protein", "plant-protein", "protein-bars", "rtd-shakes", "jerky-meat-snacks", "canned-seafood", "protein-cereal-snacks", "nut-seed-butters", "legumes-beans",
];

/** Aisles whose products are eaten the way they are bought. */
const READY: CategorySlug[] = ["protein-bars", "rtd-shakes", "jerky-meat-snacks", "canned-seafood", "greek-yogurt-cottage-cheese", "protein-cereal-snacks", "nut-seed-butters"];
const COOKED = /pancake|waffle|oatmeal|mac & cheese|muffin|noodles/i;

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]+/g, " ");
/** words that say nothing about a product */
const EMPTY = new Set("a an and any best buy cheap cheapest food foods for good high in is me most my need of on or protein proteins snack snacks some something the to what which with without".split(" "));

/** The products that fit, cheapest protein first. Words must all fit; when nothing does, any of them will do. */
export function findProducts(shop: Shop, wish: Wish): Priced[] {
  const words = plain(wish.words ?? "").split(" ").filter((w) => w.length > 1 && !EMPTY.has(w)).map((w) => w.replace(/(?<=..)s$/, ""));
  const price = (i: Priced) => (wish.week ? i.ad?.per10 : Math.min(i.price?.per10 ?? Infinity, i.ad?.per10 ?? Infinity)) ?? Infinity;
  const fits = shop.items.filter(
    (i) =>
      (!wish.aisle || i.category === wish.aisle) &&
      (!wish.diet || i.diet.includes(wish.diet)) &&
      (!wish.keeps || KEEPS.includes(i.category)) &&
      (!wish.ready || (READY.includes(i.category) && !COOKED.test(i.name))) &&
      (!wish.week || i.ad) &&
      (!wish.most || price(i) <= wish.most) &&
      // flour is the cheapest protein there is, and mostly starch
      (words.length > 0 || !i.price?.food?.grain),
  );
  const names = new Map(CATEGORIES.map((c) => [c.slug, plain(`${c.name} ${c.short}`)]));
  const text = (i: Priced) => `${plain(fullName(i))} ${names.get(i.category)} ${i.form}`;
  const all = fits.filter((i) => words.every((w) => text(i).includes(w)));
  const found = all.length || !words.length ? all : fits.filter((i) => words.some((w) => text(i).includes(w)));
  // nobody asked for one kind of food: not six kinds of beans, then
  const open = !wish.aisle && !words.length;
  const taken: Partial<Record<CategorySlug, number>> = {};
  return [...found]
    .sort((a, b) => price(a) - price(b))
    .filter((i) => !open || (taken[i.category] = (taken[i.category] ?? 0) + 1) <= 3)
    .slice(0, Math.min(wish.count ?? 8, 12));
}

/** A product in the words of the site, for a language model to pass on. */
export function facts(item: Priced, shop: Shop) {
  const most = item.price ? null : payAtMost(item, shop);
  const level = levelOf(item, shop);
  const kcal = kcalPer10(item);
  return {
    page: `/food/${item.id}`,
    name: fullName(item),
    aisle: CATEGORY[item.category].name,
    pack: packSize(item) ?? undefined,
    protein: `${grams(item.protein)} in ${item.serving}, ${grams(item.total)} in the pack`,
    calories_with_10g_of_protein: kcal == null ? undefined : Math.round(kcal),
    diets: item.diet,
    price: item.price ? priceText(item.price, item) : "no list price known",
    price_of_10g_of_protein: item.price ? unitPrice(item.price.per10) : undefined,
    this_weeks_supermarket_ads: item.ad && `${priceText(item.ad, item)}: ${unitPrice(item.ad.per10)} for 10 g of protein, until ${shortDay(item.ad.date)}`,
    a_deal_at: most ? `${most.text} or less for the pack` : undefined,
    verdict_on_list_price: level ?? undefined,
    sold_only_at: item.soldAt,
  };
}
