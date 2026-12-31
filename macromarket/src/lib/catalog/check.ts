import { amazonLink } from "@/lib/amazon/asin";
import { FOODS, proteinIn } from "@/lib/market/foods";
import { CATEGORIES } from "./categories";
import { clubPrice } from "./clubs";
import { perOne } from "./prices";
import { anchors, itemOfFood, type Shop } from "./shop";
import { shortName } from "./words";

/** What the price checker needs in the browser: limits and list prices, no product data. */
export interface CheckData {
  kinds: {
    slug: string;
    name: string;
    /** "a tub of whey" */
    one: string;
    pack: { word: string; servings: number; protein: number };
    great: number;
    good: number;
    usual: number;
    prices: number[];
    /** the price to beat: what a warehouse club asks on an ordinary day */
    club: { name: string; per10: number } | null;
    /** the lowest list prices among those with a checked Amazon address, one of each brand */
    cheapest: { id: string; name: string; per10: number; asin: string }[];
  }[];
  foods: {
    id: string;
    name: string;
    unit: string;
    /** grams of protein in one unit */
    protein: number;
    average: number | null;
    /** in the newest supermarket ads */
    ad: number | null;
    /** those ads have ended, the next ones are not out yet */
    over: boolean;
    href: string;
  }[];
  /** chicken breast, per 10 g of protein */
  breast: number;
}

export function checkData(shop: Shop): CheckData {
  const round = (n: number) => Math.round(n * 10) / 10;
  return {
    kinds: CATEGORIES.flatMap((c) => {
      const y = shop.yardsticks[c.slug];
      if (!y) return [];
      const club = clubPrice(c.slug, null);
      const brands = new Set<string | null>();
      const cheapest = shop.items
        .filter((i) => i.category === c.slug && i.price?.kind === "maker" && amazonLink(i)?.exact && !brands.has(i.brand) && brands.add(i.brand))
        .slice(0, 3);
      return [
        {
          slug: c.slug,
          name: c.short,
          one: c.one,
          pack: c.pack,
          great: y.great,
          good: y.good,
          usual: y.usual,
          prices: y.prices.map(round),
          club: club && { name: `${club.item.brand} at ${club.item.store}`, per10: round(club.per10) },
          cheapest: cheapest.map((i) => ({ id: i.id, name: shortName(i), per10: round(i.price!.per10), asin: i.asin! })),
        },
      ];
    }),
    foods: FOODS.filter((f) => !f.grain).map((food) => {
      const item = itemOfFood(shop, food);
      return {
        id: food.id,
        name: food.name,
        unit: food.unit,
        protein: round(proteinIn(food)),
        average: item.price?.kind === "average" ? Math.round(perOne(item.price)) : null,
        ad: item.lastAd ? Math.round(perOne(item.lastAd)) : null,
        over: Boolean(item.lastAd?.over),
        href: `/food/${item.id}`,
      };
    }),
    breast: anchors(shop).breast.price!.per10,
  };
}
