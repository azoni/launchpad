import { unitPrice } from "@/lib/format";
import { FOOD_OF_PRODUCT } from "@/lib/market/foods";
import type { Priced } from "./prices";
import { kcalPer10, packProtein } from "./products";
import { anchors, isPlainFood, itemOfFood, type Shop } from "./shop";
import type { CategorySlug } from "./types";

/** The best lists: one question each, answered by a rule that is printed on the page. */
export interface BestList {
  slug: string;
  title: string;
  /** the question people type */
  question: string;
  /** how the ranking is made, in one sentence */
  rule: string;
  intro: (shop: Shop) => string;
  category?: CategorySlug;
  pick: (item: Priced, shop: Shop) => boolean;
  /** cheapest protein first when left out */
  sort?: (a: Priced, b: Priced) => number;
}

const maker = (i: Priced) => i.price?.kind === "maker";

/** Black, kidney and pinto beans share one official price: a list needs them only once. */
const once = (i: Priced, shop: Shop) => !isPlainFood(i.id) || itemOfFood(shop, FOOD_OF_PRODUCT[i.id].food).id === i.id;

/** "2.2 times": the cheapest and the most expensive of an aisle, measured in chicken breast */
function againstBreast(shop: Shop, slug: CategorySlug): [string, string] {
  const breast = anchors(shop).breast.price!.per10;
  const prices = shop.yardsticks[slug]!.prices;
  return [prices[0], prices.at(-1)!].map((p) => (p / breast).toFixed(1)) as [string, string];
}

export const LISTS: BestList[] = [
  {
    slug: "cheapest-protein-overall",
    title: "Cheapest protein of all",
    question: "What is the cheapest source of protein?",
    rule: "Everything we have a price for, sorted by what 10 grams of protein cost: groceries at the US average or, where there is none, at the price in the supermarket ads; packaged products at the maker's list price.",
    intro: () =>
      "Dried beans, chicken legs, eggs and milk beat nearly every powder. Only plain pea protein keeps up. Flour and pasta are cheap per gram as well, but they are mostly starch, so we leave them out here.",
    pick: (i, shop) => Boolean(i.price) && !i.price!.food?.grain && once(i, shop),
  },
  {
    slug: "cheapest-protein-powder",
    title: "Cheapest protein powders",
    question: "Which protein powder is the cheapest?",
    rule: "Whey, casein and plant powders with a list price in the maker's own shop, sorted by what 10 grams of protein cost.",
    intro: () =>
      "Plain pea protein is the cheapest powder you can buy. Whey became much more expensive in 2026, so the plain powders without flavor and sweetener are worth a second look.",
    pick: (i) => maker(i) && (i.category === "whey-protein" || i.category === "plant-protein"),
  },
  {
    slug: "cheapest-vegan-protein",
    title: "Cheapest vegan protein",
    question: "What is the cheapest vegan protein?",
    rule: "Everything without animal ingredients that has a price, sorted by what 10 grams of protein cost.",
    intro: () =>
      "Dried beans come first, wheat gluten and plain pea protein right behind them. Flavored vegan powders cost several times as much for the same protein.",
    pick: (i, shop) => Boolean(i.price) && i.diet.includes("vegan") && !i.price!.food?.grain && once(i, shop),
  },
  {
    slug: "cheapest-protein-bars",
    title: "Cheapest protein bars",
    question: "Which protein bars are the best value?",
    rule: "Bars with a list price in the maker's own shop, sorted by what 10 grams of protein cost.",
    intro: (shop) => {
      const [low, high] = againstBreast(shop, "protein-bars");
      return `The cheapest bar here costs ${low} times as much per gram of protein as chicken breast, the most expensive one ${high} times. The brand matters more than the flavor.`;
    },
    category: "protein-bars",
    pick: (i) => maker(i) && i.category === "protein-bars",
  },
  {
    slug: "cheapest-protein-shakes",
    title: "Cheapest protein shakes",
    question: "Which ready-to-drink shake is the cheapest?",
    rule: "Ready-to-drink shakes by the case, at the maker's list price, sorted by what 10 grams of protein cost.",
    intro: () =>
      "Bigger bottles are the better deal: the new 42 to 45 gram shakes cost less per gram than the 20 gram ones. Costco and Sam's Club undercut them all by about a third, but only for members.",
    category: "rtd-shakes",
    pick: (i) => maker(i) && i.category === "rtd-shakes",
  },
  {
    slug: "cheapest-canned-fish-protein",
    title: "Canned fish by its protein",
    question: "Which canned fish has the most protein?",
    rule: "Canned tuna, salmon, sardines and other fish, sorted by the protein in the whole pack for its calories. Few makers sell cans directly, so most have no list price.",
    intro: () =>
      "Nearly every can is an excellent source: most hold 15 to 30 grams of protein for 70 to 200 calories. Tuna in water is the leanest. Sardines and salmon have more fat, and more omega-3 with it.",
    category: "canned-seafood",
    pick: (i) => i.category === "canned-seafood" && i.kcal != null,
    sort: (a, b) => kcalPer10(a)! - kcalPer10(b)!,
  },
  {
    slug: "high-protein-low-calorie",
    title: "Most protein for the fewest calories",
    question: "Which foods have a lot of protein and few calories?",
    rule: "Everything with at least 10 grams of protein in a serving, sorted by the calories that come with 10 grams of protein. Pure protein has 40.",
    intro: () =>
      "White fish, shrimp, egg whites, chicken breast and whey isolate are close to pure protein. This list ignores the price; where we have one, it stands in the last column.",
    pick: (i) => i.kcal != null && i.protein >= 10 && kcalPer10(i)! <= 55 && kcalPer10(i)! >= 39,
    sort: (a, b) => kcalPer10(a)! - kcalPer10(b)! || packProtein(b) - packProtein(a),
  },
  {
    slug: "keto-protein-snacks",
    title: "Low-carb protein snacks",
    question: "Which protein snacks fit a keto diet?",
    rule: "Bars, chips, jerky and other snacks that are low in carbohydrate by their label and have a list price, sorted by what 10 grams of protein cost.",
    intro: (shop) =>
      `Low-carb snacks get their protein from meat, milk or eggs, and that costs money. None of them comes near a boiled egg: ${unitPrice(anchors(shop).eggs.price!.per10)} for 10 grams of protein at the US average.`,
    pick: (i) =>
      maker(i) && (i.diet.includes("keto") || i.diet.includes("low-carb")) && ["protein-bars", "protein-cereal-snacks", "jerky-meat-snacks"].includes(i.category),
  },
];

export const listBySlug = (slug: string) => LISTS.find((l) => l.slug === slug);

export function rankList(list: BestList, shop: Shop): Priced[] {
  const items = shop.items.filter((i) => list.pick(i, shop));
  return list.sort ? items.sort(list.sort) : items;
}

/** the lists a product stands on, with its place */
export const placesOf = (item: Priced, shop: Shop) =>
  LISTS.flatMap((list) => {
    const at = rankList(list, shop).findIndex((i) => i.id === item.id);
    return at < 0 || (isPlainFood(item.id) && at > 25) ? [] : [{ list, place: at + 1 }];
  });
