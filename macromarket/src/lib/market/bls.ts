import { usDay } from "@/lib/format";

/**
 * Official US average grocery prices: the Bureau of Labor Statistics' "Average Price Data",
 * collected in stores every month for the Consumer Price Index.
 *
 * Without a key the service answers 25 questions a day, each with at most 25 series over 10
 * years. One question a month is all the site needs.
 */

/** Month by month from `first`, prices in dollars. null where the Bureau published nothing. */
export interface MonthlyPrices {
  first: string; // "2017-01"
  prices: (number | null)[];
}

export interface BlsSnapshot {
  fetchedAt: string; // "2026-12-30"
  /** the newest month with food prices, "2026-11" */
  latest: string;
  series: Record<string, MonthlyPrices>;
}

interface BlsAnswer {
  status: string;
  message?: string[];
  Results?: {
    series: { seriesID: string; data: { year: string; period: string; value: string }[] }[];
  };
}

export const monthIndex = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return y * 12 + (m - 1);
};
export const monthAt = (index: number) =>
  `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;

/** The month `back` months before the last one of a series, with its price (null if missing). */
export function priceBack(series: MonthlyPrices, back: number): { month: string; price: number | null } {
  const at = series.prices.length - 1 - back;
  return {
    month: monthAt(monthIndex(series.first) + at),
    price: series.prices[at] ?? null,
  };
}

/** Every month with its price, oldest first. */
export function pointsOf(series: MonthlyPrices): { month: string; price: number }[] {
  const start = monthIndex(series.first);
  return series.prices.flatMap((price, i) =>
    price == null ? [] : [{ month: monthAt(start + i), price }],
  );
}

export function parseBls(answer: BlsAnswer, fetchedAt: string): BlsSnapshot {
  if (answer.status !== "REQUEST_SUCCEEDED" || !answer.Results) {
    throw new Error(`BLS: ${answer.status} ${(answer.message ?? []).join("; ").slice(0, 200)}`);
  }
  const series: Record<string, MonthlyPrices> = {};
  let latest = "";
  for (const { seriesID, data } of answer.Results.series) {
    const byMonth = new Map<number, number>();
    for (const d of data) {
      const price = Number(d.value); // "-" for a month without a survey, such as October 2025
      if (/^M(0[1-9]|1[0-2])$/.test(d.period) && price > 0) {
        byMonth.set(Number(d.year) * 12 + Number(d.period.slice(1)) - 1, price);
      }
    }
    if (!byMonth.size) continue;
    const first = Math.min(...byMonth.keys());
    const last = Math.max(...byMonth.keys());
    const prices: (number | null)[] = [];
    for (let i = first; i <= last; i++) prices.push(byMonth.get(i) ?? null);
    series[seriesID] = { first: monthAt(first), prices };
    // the pay in the same answer comes out days before the food prices of that month
    if (seriesID.startsWith("APU") && monthAt(last) > latest) latest = monthAt(last);
  }
  return { fetchedAt, latest, series };
}

/**
 * Puts a new answer behind the history we have. The Bureau gives ten years at most, so every January
 * its answer begins a year later, and now and then a series is missing from it. What an answer does
 * not have stays as it was.
 */
export function joinBls(old: BlsSnapshot, fresh: BlsSnapshot): BlsSnapshot {
  const price = (s: MonthlyPrices, month: number) => s.prices[month - monthIndex(s.first)] ?? null;
  const series = { ...old.series };
  for (const [id, now] of Object.entries(fresh.series)) {
    const before = old.series[id] ?? now;
    const first = Math.min(monthIndex(before.first), monthIndex(now.first));
    const end = Math.max(monthIndex(before.first) + before.prices.length, monthIndex(now.first) + now.prices.length);
    // the Bureau corrects a price now and then, so the new answer goes first
    series[id] = { first: monthAt(first), prices: Array.from({ length: end - first }, (_, i) => price(now, first + i) ?? price(before, first + i)) };
  }
  return { ...fresh, latest: fresh.latest > old.latest ? fresh.latest : old.latest, series };
}

/** Ask for the last ten calendar years of the given series: more is not given in one answer. */
export async function fetchBls(ids: string[], today: Date): Promise<BlsSnapshot> {
  const year = today.getUTCFullYear();
  const response = await fetch("https://api.bls.gov/publicAPI/v2/timeseries/data/", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ seriesid: ids, startyear: String(year - 9), endyear: String(year) }),
    signal: AbortSignal.timeout(20_000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`BLS answered ${response.status}`);
  return parseBls((await response.json()) as BlsAnswer, usDay(today));
}
