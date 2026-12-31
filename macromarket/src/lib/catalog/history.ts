import { monthName } from "@/lib/format";
import { monthAt, monthIndex, type BlsSnapshot } from "@/lib/market/bls";
import { FOOD_BY_ID, proteinIn, type Food } from "@/lib/market/foods";

/** Price histories of plain foods, as steps and lines for a chart. */
export interface History {
  months: string[];
  steps: string[];
  years: { at: number; text: string }[];
  lines: { name: string; food: Food; values: (number | null)[] }[];
}

/** In cents: for 10 g of protein, or with `per10` off for what the store sells. */
export function historyOf(
  bls: BlsSnapshot,
  foods: { id: string; name?: string }[],
  { per10 = true, everyYears = 1 } = {},
): History {
  const known = foods.flatMap(({ id, name }) => {
    const food = FOOD_BY_ID[id];
    const series = food.series && bls.series[food.series];
    return series ? [{ food, series, name: name ?? food.name }] : [];
  });
  const first = Math.min(...known.map((f) => monthIndex(f.series.first)));
  const last = monthIndex(bls.latest);
  const months = Array.from({ length: last - first + 1 }, (_, i) => monthAt(first + i));
  const newest = Number(bls.latest.slice(0, 4));
  return {
    months,
    steps: months.map(monthName),
    years: months.flatMap((month, at) => {
      const year = Number(month.slice(0, 4));
      return month.endsWith("-01") && (newest - year) % everyYears === 0 ? [{ at, text: String(year) }] : [];
    }),
    lines: known.map(({ food, name, series }) => {
      const shift = monthIndex(series.first) - first;
      const scale = per10 ? 1000 / proteinIn(food) : 100;
      return {
        name,
        food,
        values: months.map((_, i) => {
          const price = series.prices[i - shift];
          return price == null ? null : Math.round(price * scale * 10) / 10;
        }),
      };
    }),
  };
}
