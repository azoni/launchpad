import type { PackProps } from "@/components/pack/Pack";
import { FOOD_BY_ID, proteinIn } from "@/lib/market/foods";
import { basketOf, summary } from "./basket";
import type { DayData, Portion } from "./portions";
import { perOne } from "./prices";
import { itemOfFood, type Shop } from "./shop";
import type { CategorySlug } from "./types";
import { quantile } from "./yardstick";

/** What a day of protein is put together from, with today's prices. For the calculator. */
interface FoodPortion {
  food: string;
  id?: string;
  name: string;
  portion: string;
  /** share of the food's unit one portion takes: 1/12 of a dozen */
  share: number;
  /** how it is counted: portions, or parts of one */
  count?: { parts: number; one: string; many: string; step: number };
}

/** A cup of cooked beans holds 15.4 g of protein (USDA 175200, 171 g), which is 72 g of dry beans. */
const CUP_OF_BEANS = 72 / 453.592;

const FOOD_PORTIONS: FoodPortion[] = [
  { food: "eggs", name: "Eggs", portion: "1 large egg", share: 1 / 12, count: { parts: 1, one: "egg", many: "eggs", step: 1 } },
  { food: "chicken-breast", name: "Chicken breast", portion: "4 oz, weighed raw", share: 1 / 4, count: { parts: 4, one: "oz, raw", many: "oz, raw", step: 1 } },
  { food: "ground-beef", name: "Ground beef", portion: "4 oz, weighed raw", share: 1 / 4, count: { parts: 4, one: "oz, raw", many: "oz, raw", step: 1 } },
  { food: "pork-chops", name: "Pork chop, boneless", portion: "4 oz, weighed raw", share: 1 / 4 },
  { food: "milk-low-fat", name: "Low-fat milk", portion: "1 cup", share: 1 / 16, count: { parts: 1, one: "cup", many: "cups", step: 0.5 } },
  { food: "greek-yogurt", name: "Greek yogurt, plain", portion: "3/4 cup", share: 170 / 907.18, count: { parts: 0.75, one: "cup", many: "cups", step: 0.5 } },
  { food: "cottage-cheese", name: "Cottage cheese", portion: "1/2 cup", share: 113 / 680.39 },
  { food: "cheddar", name: "Cheddar", portion: "1 oz", share: 1 / 16 },
  { food: "dried-beans", name: "Beans", portion: "1 cup, cooked", share: CUP_OF_BEANS, count: { parts: 1, one: "cup, cooked", many: "cups, cooked", step: 0.5 } },
  { food: "pasta", name: "Pasta", portion: "2 oz, weighed dry", share: 1 / 8 },
  { food: "bread", name: "White bread", portion: "2 slices", share: 57 / 453.592 },
];

/** Packaged protein at a middling list price: half of the products of its kind cost less. */
const MADE: { category: CategorySlug; id: string; name: string; portion: string; protein: number; one: string; many: string; step: number }[] = [
  { category: "whey-protein", id: "whey", name: "Whey powder", portion: "1 scoop", protein: 25, one: "scoop", many: "scoops", step: 0.5 },
  { category: "plant-protein", id: "plant", name: "Plant powder", portion: "1 scoop", protein: 21, one: "scoop", many: "scoops", step: 0.5 },
  { category: "protein-bars", id: "bar", name: "Protein bar", portion: "1 bar", protein: 20, one: "bar", many: "bars", step: 0.5 },
  { category: "rtd-shakes", id: "shake", name: "Protein shake", portion: "1 bottle", protein: 30, one: "bottle", many: "bottles", step: 0.5 },
];

export const DAY_PACKS: Record<string, PackProps> = {
  ...Object.fromEntries(FOOD_PORTIONS.map((p) => [p.food, FOOD_BY_ID[p.food].pack])),
  whey: { kind: "tub", color: "navy", label: "Whey" },
  plant: { kind: "pouch", color: "green", label: "Plant" },
  bar: { kind: "barbox", color: "purple", label: "Bars" },
  shake: { kind: "cartons", color: "brown", label: "Shake" },
};

export function dayData(shop: Shop): DayData {
  // four digits, so that a price per 10 g prints the same here as everywhere else
  const round = (n: number) => Math.round(n * 10000) / 10000;
  const foods = FOOD_PORTIONS.flatMap((p): Portion[] => {
    const food = FOOD_BY_ID[p.food];
    const item = itemOfFood(shop, food);
    if (!item.price) return [];
    const protein = round(proteinIn(food) * p.share);
    return [
      {
        id: p.food,
        name: p.name,
        portion: p.portion,
        protein,
        cents: round(perOne(item.price) * p.share),
        href: `/food/${item.id}`,
        basis: item.price.kind,
        ...(p.count ? { count: { protein: round(protein / p.count.parts), one: p.count.one, many: p.count.many, step: p.count.step } } : {}),
      },
    ];
  });
  const made = MADE.flatMap((m): Portion[] => {
    const y = shop.yardsticks[m.category];
    if (!y) return [];
    return [
      {
        id: m.id,
        name: m.name,
        portion: m.portion,
        protein: m.protein,
        cents: round((quantile(y.prices, 0.5) * m.protein) / 10),
        href: `/category/${m.category}`,
        basis: "maker",
        count: { protein: m.protein, one: m.one, many: m.many, step: m.step },
      },
    ];
  });
  const mix = summary(basketOf(shop.market.bls)).now;
  return { portions: [...foods, ...made], mix: round(mix.cents ?? 0), month: mix.month };
}
