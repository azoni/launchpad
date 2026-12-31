import type { ReactNode } from "react";
import type { Priced } from "@/lib/catalog/prices";
import type { Shop } from "@/lib/catalog/shop";
import type { Source } from "@/lib/nutrition";

export type { Source };

/**
 * A guide. The text lives in the repository, so every change to it can be traced; figures that
 * move are read from the shop when the page is built.
 */
export interface Article {
  slug: string;
  /** the headline, usually the question people type */
  title: string;
  /** for search results and previews, up to 160 characters */
  description: string;
  /** under the headline: the answer itself, in two or three sentences */
  lead: (shop: Shop) => string;
  published: string;
  /** the day the text was last checked, not the day a price moved */
  updated: string;
  sources: Source[];
  /** guides to read next, by slug */
  more: string[];
  Body: (props: { shop: Shop }) => ReactNode;
  /**
   * Products to order, in a table below the text. Chosen by price and never by hand; `rule` says
   * how. Guides about groceries have none: nobody orders chicken from Amazon.
   */
  order?: { title: string; rule: string; pick: (shop: Shop) => Priced[] };
}
