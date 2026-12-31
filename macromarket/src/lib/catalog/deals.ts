import { dealPrice } from "./clubs";
import { amazonLink } from "./order";
import type { Priced } from "./prices";
import type { Shop } from "./shop";
import type { CategorySlug } from "./types";

/** Well-known products with a checked Amazon address, by kind. */
export const KNOWN: { kind: CategorySlug; ids: string[] }[] = [
  {
    kind: "whey-protein",
    ids: [
      "optimum-nutrition-gold-standard-whey",
      "dymatize-iso-100-whey-isolate-5lb",
      "nutricost-whey-protein-concentrate-5lb",
      "muscletech-nitro-tech-100-whey-gold-double-rich-chocolate",
      "rule-1-whey-protein-chocolate-fudge",
      "nutricost-casein-protein-unflavored",
      "isopure-zero-carb-whey-3lb",
      "optimum-nutrition-gold-standard-100-whey-double-rich-chocolate",
      "premier-protein-whey-powder-2lb",
    ],
  },
  {
    kind: "rtd-shakes",
    ids: [
      "premier-protein-shake-12pack",
      "fairlife-core-power-elite-12pack",
      "fairlife-nutrition-plan-30g-12pack",
      "nurri-ultra-filtered-milk-shake-chocolate-30-g",
      "ensure-max-protein-shake-12pack",
      "muscle-milk-genuine-25g-12pack",
      "muscle-milk-pro-40-shake-12pack",
      "orgain-30-g-protein-shake-chocolate-fudge",
      "quest-protein-shake-30g-12pack",
      "owyn-pro-elite-shake-12pack",
    ],
  },
  {
    kind: "protein-bars",
    ids: [
      "quest-protein-bar-cookies-cream-12pack",
      "barebells-caramel-cashew-12pack",
      "pure-protein-bars-chocolate-deluxe-12pack",
      "built-puff-protein-bar-brownie-batter",
      "one-bar-birthday-cake-12pack",
      "clif-builders-chocolate-12pack",
      "rxbar-chocolate-sea-salt-12pack",
      "think-high-protein-bar-10pack",
    ],
  },
  {
    kind: "plant-protein",
    ids: [
      "orgain-organic-plant-protein",
      "naked-pea-protein-5lb",
      "nutricost-organic-pea-protein-isolate-unflavored",
      "anthonys-premium-pea-protein-2lb",
      "vega-sport-premium-protein-4lb",
      "garden-of-life-sport-plant-protein-vanilla",
      "ghost-vegan-protein-2lb",
      "owyn-plant-protein-powder-1-1lb",
    ],
  },
];

/** Well known, of every kind, and with a photo of the package that looks good on its own: these open the front page. */
export const BEST_KNOWN = [
  "optimum-nutrition-gold-standard-whey",
  "pure-protein-bars-chocolate-deluxe-12pack",
  "dymatize-iso-100-whey-isolate-5lb",
  "muscle-milk-genuine-25g-12pack",
  "orgain-organic-plant-protein",
  "isopure-zero-carb-whey-3lb",
];

/** Four of them in the few words that fit on the picture beside a link to the front page. */
export const ON_PICTURE: [id: string, words: string][] = [
  ["pure-protein-bars-chocolate-deluxe-12pack", "Pure Protein bars, 12-pack"],
  ["muscle-milk-genuine-25g-12pack", "Muscle Milk shakes, 12-pack"],
  ["orgain-organic-plant-protein", "Orgain plant powder, 2 lb"],
  ["optimum-nutrition-gold-standard-whey", "Gold Standard whey, 5 lb"],
];

/** Everyday fresh food that Amazon and Whole Foods both sell, for the front page. */
export const FRESH_KNOWN = [
  "large-eggs-dozen",
  "chicken-breast-boneless-skinless",
  "milk-2-percent-gallon",
  "pork-loin-chops-boneless",
  "cottage-cheese",
  "greek-yogurt",
  "ground-turkey-93-lean",
  "ground-beef-90-lean",
];

export interface DealLine {
  item: Priced;
  url: string;
  /** the price at which it is a deal, in cents */
  deal: number;
}

/** The products of a list that are on Amazon, each with the price to wait for. */
export const dealLines = (shop: Shop, ids: string[]): DealLine[] =>
  ids.flatMap((id) => {
    const item = shop.byId.get(id);
    const link = item && amazonLink(item);
    const deal = item && !item.gone ? dealPrice(item) : null;
    return item && link?.exact && deal ? [{ item, url: link.url, deal }] : [];
  });
