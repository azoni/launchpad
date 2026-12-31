import { readFileSync } from "node:fs";
import { buildShop, type Shop } from "@/lib/catalog/shop";
import type { AdReport, PdfWord } from "@/lib/market/adReport";
import { parseAdReport } from "@/lib/market/adReport";
import adsFile from "@/data/market/ads.json";
import blsFile from "@/data/market/bls.json";
import listsFile from "@/data/market/lists.json";
import type { Market } from "@/lib/market/store";

/** The prices the site starts from, as committed. */
export const market = { bls: blsFile, ads: adsFile, lists: listsFile, amazon: null } as unknown as Market;

const DAY = 24 * 60 * 60 * 1000;

/** The shop so many days after the last supermarket ads ended (noon in New York). */
export const shopAt = (days: number, m: Market = market): Shop => buildShop(m, Date.parse(`${m.ads.to}T17:00:00Z`) + days * DAY);

/** The last day of the ads: everything is running. */
export const shop = shopAt(0);

export function savedReport(id: string): AdReport {
  const pages = JSON.parse(readFileSync(`test/fixtures/ads-${id}.json`, "utf8")) as [number, number, string][][];
  return parseAdReport(pages.map((page) => page.map(([x, y, text]): PdfWord => ({ x, y, text }))));
}

/** Words that a missing figure leaves behind in a text. */
export const HOLES = /undefined|NaN|null|\[object|Infinity|\$-|  /;
