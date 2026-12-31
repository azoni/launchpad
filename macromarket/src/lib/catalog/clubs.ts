import file from "@/data/clubs.json";
import { usDay } from "@/lib/format";
import type { Source } from "@/lib/nutrition";
import type { Priced } from "./prices";
import type { CategorySlug } from "./types";

/**
 * What Costco and Sam's Club ask for packaged protein, kept by hand. A sale shows from its first
 * to its last day and then disappears by itself; the usual price stays as the price to beat.
 */
export interface ClubItem {
  store: string;
  brand: string;
  name: string;
  category: CategorySlug;
  /** protein in the pack */
  grams: number;
  /** the price on an ordinary day, in cents */
  usual: number;
  /** our own page about it */
  product?: string;
  sale?: { cents: number; from: string; until: string; limit?: number };
}

export const CLUBS = file as { checked: string; sources: Source[]; items: ClubItem[] };

export interface ClubSale extends ClubItem {
  sale: NonNullable<ClubItem["sale"]>;
  /** cents for 10 g of protein during the sale */
  per10: number;
}

/** The sales that run on that day, cheapest protein first. */
export function clubSales(day = usDay()): ClubSale[] {
  return CLUBS.items
    .flatMap((i) => (i.sale && i.sale.from <= day && day <= i.sale.until ? [{ ...i, sale: i.sale, per10: (i.sale.cents / i.grams) * 10 }] : []))
    .sort((a, b) => a.per10 - b.per10);
}

const usual = (i: ClubItem) => (i.usual / i.grams) * 10;

/** Kinds where the clubs' price is a fair measure. One yogurt with extra protein says nothing about plain yogurt. */
const MEASURED: CategorySlug[] = ["whey-protein", "plant-protein", "protein-bars", "rtd-shakes"];

/** The clubs' price on an ordinary day, for 10 g of protein: of this brand if they sell it, else the highest of its kind. */
export function clubPrice(category: CategorySlug, brand: string | null): { per10: number; item: ClubItem; own: boolean } | null {
  if (!MEASURED.includes(category)) return null;
  const kind = CLUBS.items.filter((i) => i.category === category);
  const own = kind.filter((i) => i.brand === brand);
  const from = (own.length ? own : kind).sort((a, b) => usual(b) - usual(a))[0];
  return from ? { per10: usual(from), item: from, own: own.length > 0 } : null;
}

/** Down to whole dollars, or to the cent for something that costs less than ten. */
export const roundDown = (cents: number) => (cents >= 1000 ? Math.floor(cents / 100) * 100 : Math.floor(cents));

/**
 * The price at which a pack is a deal: no more than the same protein costs in the clubs on an
 * ordinary day, and at least a tenth below what the maker itself asks. In cents, with the club it is
 * measured by, or null where the maker's own price sets the limit.
 */
export function dealOf(item: Priced): { cents: number; store: string | null } | null {
  const club = clubPrice(item.category, item.brand);
  if (!club || item.total <= 0) return null;
  const there = (club.per10 * item.total) / 10;
  const below = item.price?.kind === "maker" ? ((item.price.per10 * item.total) / 10) * 0.9 : Infinity;
  return { cents: roundDown(Math.min(there, below)), store: there <= below ? club.item.store : null };
}

export const dealPrice = (item: Priced): number | null => dealOf(item)?.cents ?? null;
