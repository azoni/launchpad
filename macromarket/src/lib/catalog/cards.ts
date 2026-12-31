import type { FoodCard } from "@/components/photo/FoodCards";
import { foodPhoto } from "@/lib/photos";
import { amazonLink } from "./order";
import type { Priced } from "./prices";
import { priceShort, priceText, shortName } from "./words";

/**
 * Which price a card shows.
 *  usual  the one the food is ranked by, and where it is from
 *  week   this week's ad; the heading above the cards says so
 *  now    the ad while there is one, otherwise the average; the card says which
 */
export type CardPrice = "usual" | "week" | "now";

/** Foods with a photo and a price, no photo twice. */
export function cardsOf(items: Priced[], count: number, which: CardPrice = "usual"): FoodCard[] {
  const seen = new Set<string>();
  return items
    .flatMap((item): FoodCard[] => {
      const price = which === "usual" ? item.price : which === "week" ? item.ad : (item.ad ?? item.price);
      const photo = foodPhoto(item.id);
      if (!price || !photo || seen.has(photo.id)) return [];
      seen.add(photo.id);
      const link = amazonLink(item);
      return [
        {
          id: item.id,
          photo,
          name: shortName(item),
          cents: price.per10,
          note: which === "week" && !price.over ? priceShort(price, item) : priceText(price, item),
          amazon: link?.url ?? null,
          wholeFoods: link?.wholeFoods ?? null,
        },
      ];
    })
    .slice(0, count);
}
