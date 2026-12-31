import { SITE } from "@/lib/site";

/** Affiliate address of one product page. */
export const affiliateUrl = (asin: string) => `https://www.amazon.com/dp/${asin}?tag=${SITE.partnerTag}`;

/** Affiliate address of a search; `more` holds Amazon's own filters. */
export const affiliateSearchUrl = (query: string, more: Record<string, string> = {}) =>
  `https://www.amazon.com/s?${new URLSearchParams({ k: query, ...more, tag: SITE.partnerTag })}`;
