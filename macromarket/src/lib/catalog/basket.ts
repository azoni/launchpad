import { FOOD_BY_ID, proteinIn, type Food } from "@/lib/market/foods";
import { monthAt, monthIndex, type BlsSnapshot, type MonthlyPrices } from "@/lib/market/bls";

/**
 * The protein basket: ten ordinary foods with an official price in every month since 2017, each
 * counted once. Its value is the average price of 10 grams of protein from them.
 */
export const BASKET = ["chicken-breast", "chicken-legs", "whole-chicken", "pork-chops", "ham-boneless", "ground-beef", "eggs", "milk-whole", "cheddar", "dried-beans"];

export interface Monthly {
  first: string;
  /** cents for 10 g of protein, month by month */
  values: (number | null)[];
}

/** One food's price of 10 g of protein, month by month. */
export function per10Series(food: Food, bls: BlsSnapshot): Monthly | null {
  const series = food.series ? bls.series[food.series] : undefined;
  if (!series) return null;
  const grams = proteinIn(food);
  return { first: series.first, values: series.prices.map((p) => (p == null ? null : (p * 1000) / grams)) };
}

/** A month the Bureau skipped takes the price of the month before, for the basket only. */
const filled = (series: MonthlyPrices, month: number): number | null => {
  const at = month - monthIndex(series.first);
  for (let i = at; i >= Math.max(0, at - 3); i--) if (series.prices[i] != null) return series.prices[i];
  return null;
};

export function basketOf(bls: BlsSnapshot): Monthly {
  const foods = BASKET.flatMap((id) => {
    const food = FOOD_BY_ID[id];
    const series = food.series && bls.series[food.series];
    return series ? [{ grams: proteinIn(food), series }] : [];
  });
  const first = Math.max(...foods.map((f) => monthIndex(f.series.first)));
  const last = monthIndex(bls.latest);
  const values = Array.from({ length: last - first + 1 }, (_, i) => {
    const prices = foods.map((f) => {
      const p = filled(f.series, first + i);
      return p == null ? null : (p * 1000) / f.grams;
    });
    return prices.some((p) => p == null) ? null : prices.reduce<number>((a, b) => a + b!, 0) / prices.length;
  });
  return { first: monthAt(first), values };
}

/** Now, a year ago, the first month, and the highest one. */
export function summary({ first, values }: Monthly) {
  const at = (i: number) => ({ month: monthAt(monthIndex(first) + i), cents: values[i] ?? null });
  const last = values.length - 1;
  const top = values.reduce<number>((best, v, i) => ((v ?? 0) > (values[best] ?? 0) ? i : best), 0);
  const low = values.reduce<number>((best, v, i) => (v != null && v < (values[best] ?? Infinity) ? i : best), 0);
  return { now: at(last), yearAgo: at(last - 12), start: at(0), high: at(top), low: at(low) };
}

export const change = (now: number | null, then: number | null) => (now == null || then == null ? null : Math.round((now / then - 1) * 100));
