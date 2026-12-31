import type { Product } from "@/lib/catalog/types";
import { SITE } from "@/lib/site";

/** Affiliate address of one product page. */
export const affiliateUrl = (asin: string) => `https://www.amazon.com/dp/${asin}?tag=${SITE.partnerTag}`;

/** Affiliate address of a search; `more` holds Amazon's own filters. */
export const affiliateSearchUrl = (query: string, more: Record<string, string> = {}) =>
  `https://www.amazon.com/s?${new URLSearchParams({ k: query, ...more, tag: SITE.partnerTag })}`;

/** Fresh food without a brand is bought in a store, not from Amazon. */
const FRESH = new Set(["poultry-lean-meat", "eggs-dairy", "seafood-whole", "greek-yogurt-cottage-cheese"]);

/**
 * Where a product is on Amazon: its page when the address was checked against the title, a search
 * otherwise, nothing when Amazon is the wrong place to buy it.
 */
export function amazonLink(p: Product): { url: string; exact: boolean } | null {
  if (p.soldAt || p.gone) return null;
  if (p.asin) return { url: affiliateUrl(p.asin), exact: true };
  if (!p.brand && FRESH.has(p.category)) return null;
  const name = p.name.replace(/\([^)]*\)/g, "").replace(/[,&]/g, " ");
  return { url: affiliateSearchUrl(`${p.brand ?? ""} ${name}`.replace(/\s+/g, " ").trim()), exact: false };
}
