import { CATEGORY } from "./categories";
import { amazonLink } from "./order";
import type { Priced } from "./prices";
import type { Shop } from "./shop";
import type { CategorySlug } from "./types";
import { besideTypical } from "./words";
import { typical } from "./yardstick";

/**
 * Which powder, bar and shake gives the most protein for the money: the front page opens with them.
 * They follow from the prices. Chosen by hand are only the well-known brands beside them, so that
 * people find one they know and see where it stands.
 */
const KINDS: { kind: CategorySlug; brands: [id: string, name: string][] }[] = [
  {
    kind: "whey-protein",
    brands: [
      ["nutricost-whey-protein-concentrate-5lb", "Nutricost"],
      ["bsn-syntha-6-whey-blend-5lb", "BSN Syntha-6"],
      ["transparent-labs-whey-isolate-2lb", "Transparent Labs"],
      ["ghost-whey-protein-2lb", "Ghost"],
    ],
  },
  {
    kind: "plant-protein",
    brands: [
      ["nutricost-organic-pea-protein-isolate-unflavored", "Nutricost"],
      ["orgain-organic-plant-protein", "Orgain"],
      ["ghost-vegan-protein-2lb", "Ghost"],
      ["kos-organic-plant-protein-2-4lb", "KOS"],
    ],
  },
  {
    kind: "protein-bars",
    brands: [
      ["clif-builders-chocolate-12pack", "Clif Builders"],
      ["built-puff-protein-bar-brownie-batter", "Built Puff"],
      ["quest-protein-bar-cookies-cream-12pack", "Quest"],
      ["perfect-bar-peanut-butter-8pack", "Perfect Bar"],
    ],
  },
  {
    kind: "rtd-shakes",
    brands: [
      ["orgain-30-g-protein-shake-chocolate-fudge", "Orgain"],
      ["quest-45-g-protein-milkshake-chocolate", "Quest"],
      ["owyn-pro-elite-shake-12pack", "OWYN"],
      ["ripple-chocolate-protein-shake-12pack", "Ripple"],
    ],
  },
];

export const BEST_KINDS = KINDS.map((k) => k.kind);

/** In stock at its maker and with a checked page on Amazon. Casein is no whey, though it shares the aisle. */
const inReach = (item: Priced) => item.price?.kind === "maker" && !item.price.maker!.soldOut && Boolean(amazonLink(item)?.exact) && !/casein/i.test(item.name);

export interface BestBuy {
  item: Priced;
  url: string;
  /** percent below the middle one of its kind */
  cheaper: number;
}

/** The cheapest protein of a kind that one can order on Amazon, as far as we know its maker's price. */
export function bestBuy(kind: CategorySlug, shop: Shop): BestBuy | null {
  // the shop's list starts with the cheapest protein
  const item = shop.items.find((i) => i.category === kind && inReach(i));
  const percent = item ? besideTypical(item, shop) : null;
  return item && percent != null ? { item, url: amazonLink(item)!.url, cheaper: -percent } : null;
}

export const bestBuys = (shop: Shop): BestBuy[] => BEST_KINDS.flatMap((kind) => bestBuy(kind, shop) ?? []);

export interface BrandLine {
  /** null for the middle one of the kind, which is no product */
  id: string | null;
  name: string;
  per10: number;
}

/** The best buy of a kind, a few well-known brands and the middle one, cheapest protein first. */
export function brandLines(kind: CategorySlug, shop: Shop): BrandLine[] {
  const best = bestBuy(kind, shop)?.item;
  const y = shop.yardsticks[kind];
  if (!best || !y) return [];
  const others = KINDS.find((k) => k.kind === kind)!.brands.flatMap(([id, name]): BrandLine[] => {
    const item = shop.byId.get(id);
    return item && !item.gone && item.brand !== best.brand && inReach(item) ? [{ id, name, per10: item.price!.per10 }] : [];
  });
  return [{ id: best.id, name: best.brand!, per10: best.price!.per10 }, { id: null, name: `Typical ${CATEGORY[kind].typical}`, per10: typical(y) }, ...others].sort((a, b) => a.per10 - b.per10);
}
