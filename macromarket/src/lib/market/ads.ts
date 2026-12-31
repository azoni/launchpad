import { usDay } from "@/lib/format";
import type { AdPrice, AdReport, AdRow } from "./adReport";
import { parseAdReport } from "./adReport";
import { AD_REPORTS, FOODS, type AdReportId, type Food } from "./foods";
import { pdfPages } from "./pdf";

/** This week's average advertised price of each food the site follows. */
export interface AdsSnapshot {
  fetchedAt: string;
  /** the ads in the newest report end between these days */
  from: string;
  to: string;
  outlets: number;
  items: Record<string, AdItem>;
}

export interface AdItem {
  now: AdPrice | null;
  lastWeek: AdPrice | null;
  lastYear: AdPrice | null;
  /** the survey this row comes from (the dairy report appears on another day) */
  from: string;
  to: string;
}

/** Fewer stores than this say little about the country. */
export const MIN_STORES = 50;

function rowFor(food: Food, rows: AdRow[]): AdRow | null {
  const { item, unit, condition, grade } = food.ad!;
  const fits = rows.filter(
    (r) =>
      r.item === item &&
      (unit == null || r.unit === unit) &&
      r.grade === (grade ?? "Conventional") &&
      // dairy rows carry no condition; for the rest "Fresh" unless the food says otherwise
      (r.condition === "" || r.condition === (condition ?? "Fresh")),
  );
  fits.sort((a, b) => (b.now?.stores ?? 0) - (a.now?.stores ?? 0));
  return fits[0] ?? null;
}

/** Pick the followed foods out of the reports. A report that is missing leaves its foods out. */
export function pickAds(reports: Partial<Record<AdReportId, AdReport>>, fetchedAt: string): AdsSnapshot {
  const items: Record<string, AdItem> = {};
  for (const food of FOODS) {
    const report = food.ad && reports[food.ad.report];
    const row = report && rowFor(food, report.rows);
    if (!row || !(row.now || row.lastWeek)) continue;
    items[food.id] = { now: row.now, lastWeek: row.lastWeek, lastYear: row.lastYear, from: report.from, to: report.to };
  }
  const all = Object.values(reports);
  const newest = all.reduce((a, b) => (b.from > a.from ? b : a));
  return {
    fetchedAt,
    from: newest.from,
    to: newest.to,
    outlets: Math.max(...all.map((r) => r.outlets ?? 0)),
    items,
  };
}

/** Read all six reports. One that fails is left out; none at all is an error. */
export async function fetchAds(today: Date): Promise<{ snapshot: AdsSnapshot; problems: string[] }> {
  const problems: string[] = [];
  const reports: Partial<Record<AdReportId, AdReport>> = {};
  await Promise.all(
    (Object.keys(AD_REPORTS) as AdReportId[]).map(async (id) => {
      try {
        const response = await fetch(AD_REPORTS[id].url, { signal: AbortSignal.timeout(20_000), cache: "no-store" });
        if (!response.ok) throw new Error(`answered ${response.status}`);
        const report = parseAdReport(await pdfPages(new Uint8Array(await response.arrayBuffer())));
        if (report.rows.length < 10) throw new Error(`only ${report.rows.length} rows, the layout may have changed`);
        reports[id] = report;
      } catch (error) {
        problems.push(`${id}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }),
  );
  if (!Object.keys(reports).length) throw new Error(`no ad report could be read (${problems.join("; ")})`);
  return { snapshot: pickAds(reports, usDay(today)), problems };
}

/** After so many days a price that is still far from the last one we believed counts as real. */
const BELIEVED_AFTER = 28 * 24 * 60 * 60 * 1000;

/**
 * Put a new reading over the old one. Foods whose report failed keep their last good row, and a
 * price that jumps to less than a third or more than three times the old one is not believed at
 * first: a report may have been misread.
 */
export function mergeAds(old: AdsSnapshot | null, fresh: AdsSnapshot): { snapshot: AdsSnapshot; doubts: string[] } {
  if (!old) return { snapshot: fresh, doubts: [] };
  const doubts: string[] = [];
  const items = { ...old.items };
  for (const [id, item] of Object.entries(fresh.items)) {
    const last = old.items[id];
    const before = last?.now?.price;
    const now = item.now?.price;
    const recent = last && Date.parse(item.to) - Date.parse(last.to) < BELIEVED_AFTER;
    if (before && now && recent && (now < before / 3 || now > before * 3)) {
      doubts.push(`${id}: ${before} to ${now}`);
      continue;
    }
    items[id] = item;
  }
  // the dairy report alone does not say how many stores were looked at
  return { snapshot: { ...fresh, outlets: fresh.outlets || old.outlets, items }, doubts };
}
