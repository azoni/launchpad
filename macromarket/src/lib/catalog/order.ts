import { affiliateSearchUrl, affiliateUrl } from "@/lib/amazon/asin";
import type { Product } from "./types";
import { spoken } from "./words";

/** The way to a product on Amazon, with our partner tag. */
export interface AmazonLink {
  url: string;
  /** its own page, the number checked against the title; otherwise a search */
  exact: boolean;
  /** what that search looks for */
  words: string | null;
  /** the same search in the Whole Foods store on Amazon */
  wholeFoods: string | null;
  /** fresh food: what one can order depends on the ZIP code */
  fresh: boolean;
}

const FRESH = new Set(["poultry-lean-meat", "eggs-dairy", "seafood-whole", "greek-yogurt-cottage-cheese"]);

/** Foods that stores call by other words than we do. */
const WORDS: Record<string, string> = {
  "chicken-breast-boneless-skinless": "boneless skinless chicken breast",
  "chicken-thighs-boneless-skinless": "boneless skinless chicken thighs",
  "eighteen-large-eggs": "large eggs 18 count",
  "large-eggs-60-count-case": "large eggs 60 count",
  "milk-2-percent-gallon": "2% reduced fat milk",
  "greek-yogurt": "plain Greek yogurt 32 oz",
  "ham-shank": "bone-in ham",
};

/** Fresh food that Whole Foods lists on Amazon, looked up in December 2026. */
const WHOLE_FOODS = new Set([
  "chicken-breast-boneless-skinless",
  "chicken-thighs-boneless-skinless",
  "chicken-thighs",
  "chicken-drumsticks",
  "whole-chicken",
  "ground-chicken-lean",
  "ground-turkey-93-lean",
  "ground-beef",
  "ground-beef-90-lean",
  "chuck-roast",
  "pork-loin-chops-boneless",
  "pork-tenderloin",
  "bacon",
  "large-eggs-dozen",
  "eighteen-large-eggs",
  "egg-whites-carton-16oz",
  "whole-milk-gallon",
  "milk-2-percent-gallon",
  "greek-yogurt",
  "cottage-cheese",
  "sharp-cheddar-block-8oz",
  "part-skim-mozzarella-block-16oz",
  "string-cheese-12pack",
  "atlantic-salmon-fillet",
  "frozen-raw-shrimp-2lb",
  "frozen-cod-fillets-2lb",
  "frozen-scallops-1lb",
]);

/**
 * Where a product is on Amazon: its page when the address was checked against the title, a search
 * for its name otherwise. Nothing for what only one chain of stores sells.
 */
export function amazonLink(p: Product): AmazonLink | null {
  if (p.soldAt || p.gone) return null;
  if (p.asin) return { url: affiliateUrl(p.asin), exact: true, words: null, wholeFoods: null, fresh: false };
  const name = p.brand ? `${p.brand} ${p.name.replace(/\([^)]*\)/g, "")}` : spoken(p, false);
  const words = WORDS[p.id] ?? name.replace(/[,&()]/g, " ").replace(/\s+/g, " ").trim();
  return {
    url: affiliateSearchUrl(words),
    exact: false,
    words,
    wholeFoods: WHOLE_FOODS.has(p.id) ? affiliateSearchUrl(words, { i: "wholefoods" }) : null,
    fresh: !p.brand && FRESH.has(p.category),
  };
}

/** On the button that leads there. */
export const orderText = (link: AmazonLink) => (link.exact ? "See today's price on Amazon" : "Find it on Amazon");
