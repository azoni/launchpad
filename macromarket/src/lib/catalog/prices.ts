import type { AdItem } from "@/lib/market/ads";
import { quoteOf, type AmazonQuote } from "@/lib/market/amazon";
import { priceBack } from "@/lib/market/bls";
import { FOOD_OF_PRODUCT, type Food } from "@/lib/market/foods";
import type { ListPrice } from "@/lib/market/lists";
import type { Market } from "@/lib/market/store";
import { usDay } from "@/lib/format";
import { packProtein } from "./products";
import type { Product } from "./types";

/**
 * Where a price comes from. Never mixed up on a page: each one is labelled.
 *  maker    the maker's own price in its own web shop
 *  average  the US average in stores, collected every month by the Bureau of Labor Statistics
 *  ads      the average in this week's supermarket ads, collected by the USDA
 */
export type PriceKind = "maker" | "average" | "ads";

export interface Price {
  kind: PriceKind;
  /** for the whole pack, in cents */
  cents: number;
  /** cents for 10 grams of protein */
  per10: number;
  /** a day (maker), a month (average) or the last day of the ads */
  date: string;
  /** ads that have ended, while the next ones are not out yet */
  over?: boolean;
  maker?: ListPrice;
  ads?: AdItem;
  food?: Food;
  /** how many of the food's unit the package holds: 2 for a bag of 2 lb */
  units?: number;
}

/** The price of one unit of a plain food, a pound or a dozen, when the package holds two or half of one. */
export const perOne = (price: Price) => price.cents / (price.units ?? 1);

export interface Priced extends Product {
  /** the price a product is ranked by */
  price: Price | null;
  /** what supermarkets advertise it for this week; null once those ads have ended */
  ad: Price | null;
  /** the newest ads we know, running or just over */
  lastAd: Price | null;
  /** Amazon's own price, when Amazon gives it to us and it is less than a day old */
  amazon: AmazonQuote | null;
  /** grams of protein in the whole pack */
  total: number;
}

const per10 = (cents: number, grams: number) => (cents / grams) * 10;

const DAY = 24 * 60 * 60 * 1000;
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

/**
 * The USDA publishes a new survey every Friday, and the ads in it end by the Thursday after. Two
 * days later at the latest the old one no longer counts as "this week"; five weeks later it says
 * nothing about today.
 */
const ADS_RUN_ON = 2;
const ADS_FORGOTTEN = 35;

/** A maker's price that could not be confirmed for so long, while others could, is no longer used. */
const LIST_FORGOTTEN = 45;
export const isRecent = (price: ListPrice, market: Market) => daysBetween(price.checked, market.lists.fetchedAt.slice(0, 10)) <= LIST_FORGOTTEN;

/** `keep`: use the maker's price however long ago it was checked. */
export function priceProduct(p: Product, market: Market, now: number, keep = false): Priced {
  const total = packProtein(p);
  const priced: Priced = { ...p, total, price: null, ad: null, lastAd: null, amazon: quoteOf(market.amazon, p.asin, now) };

  const plain = FOOD_OF_PRODUCT[p.id];
  if (plain) {
    const { food, units } = plain;
    const series = food.series && market.bls.series[food.series];
    if (series) {
      const { month, price } = priceBack(series, 0);
      if (price) {
        const cents = price * 100 * units;
        priced.price = { kind: "average", cents, per10: per10(cents, total), date: month, food, units };
      }
    }
    const item = market.ads.items[food.id];
    const age = item ? daysBetween(item.to, usDay(new Date(now))) : Infinity;
    if (item?.now && age <= ADS_FORGOTTEN) {
      const cents = item.now.price * 100 * units;
      const over = age > ADS_RUN_ON;
      priced.lastAd = { kind: "ads", cents, per10: per10(cents, total), date: item.to, ads: item, food, units, over };
      if (!over) priced.ad = priced.lastAd;
    }
    priced.price ??= priced.lastAd;
    return priced;
  }

  const maker = market.lists.prices[p.id];
  if (maker && (keep || isRecent(maker, market))) {
    const grams = (maker.servings ?? p.servings) * p.protein;
    priced.price = { kind: "maker", cents: maker.cents, per10: per10(maker.cents, grams), date: maker.checked, maker };
  }
  return priced;
}

/** Cheapest protein first; products without a price at the end, by name. */
export function byPrice(a: Priced, b: Priced): number {
  if (a.price && b.price) return a.price.per10 - b.price.per10 || a.name.localeCompare(b.name);
  if (a.price || b.price) return a.price ? -1 : 1;
  return (a.brand ?? a.name).localeCompare(b.brand ?? b.name) || a.name.localeCompare(b.name);
}
