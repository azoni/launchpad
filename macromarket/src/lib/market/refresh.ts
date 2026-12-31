import { allAsins, PRODUCT_BY_ID } from "@/lib/catalog/products";
import { fetchAds, mergeAds } from "./ads";
import { refreshAmazon } from "./amazon";
import { fetchBls, joinBls, type BlsSnapshot } from "./bls";
import { BLS_SERIES, FOODS, foodPage } from "./foods";
import { refreshLists } from "./lists";
import { getMarketNow, saveAds, saveMarket } from "./store";

export type RefreshTask = "bls" | "ads" | "lists" | "amazon";
export const REFRESH_TASKS: RefreshTask[] = ["bls", "ads", "lists", "amazon"];

export interface RefreshReport {
  task: RefreshTask;
  /** true when pages have something new to show */
  changed: boolean;
  /** the pages whose figures changed, for search engines */
  pages: string[];
  note: string;
  problems: string[];
}

/** How many makers' prices are asked for in one run. With two runs a day each comes round every two to three days. */
const LISTS_A_RUN = 24;
/** The server stops a request after 26 seconds: asking ends early enough to save what came in. */
const TIME = 16_000;

const monthBefore = (day: Date) =>
  new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);

/** Series whose newest price is more than twice or less than half the month before. */
function doubtfulSeries(bls: BlsSnapshot): string[] {
  return Object.entries(bls.series).flatMap(([id, { prices }]) => {
    const known = prices.filter((p): p is number => p != null);
    const [before, now] = known.slice(-2);
    return before && now && (now > before * 2 || now < before / 2) ? [`${id}: ${before} to ${now}`] : [];
  });
}

export async function refresh(task: RefreshTask, today = new Date()): Promise<RefreshReport> {
  const market = await getMarketNow();
  const done = (changed: boolean, note: string, problems: string[] = [], pages: string[] = []): RefreshReport => ({ task, changed, pages, note, problems });

  if (task === "bls") {
    const due = monthBefore(today);
    // last month's prices come out with the inflation report, between the 10th and the 15th
    if (market.bls.latest >= due) return done(false, `already have ${market.bls.latest}`);
    if (today.getUTCDate() < 10) return done(false, `${due} is not out yet`);
    const fresh = await fetchBls(BLS_SERIES, today);
    const missing = BLS_SERIES.filter((id) => !fresh.series[id]);
    if (missing.length > BLS_SERIES.length * 0.2) {
      return done(false, "too few series came back, kept the old ones", [`${BLS_SERIES.length - missing.length} of ${BLS_SERIES.length}`]);
    }
    if (fresh.latest <= market.bls.latest) return done(false, `${due} is not out yet`);
    // what is missing or not believed keeps the figures it had
    const doubts = doubtfulSeries(fresh);
    for (const doubt of doubts) delete fresh.series[doubt.split(":")[0]];
    await saveMarket("bls", joinBls(market.bls, fresh));
    return done(
      true,
      `average prices up to ${fresh.latest}`,
      [...doubts, ...missing.map((id) => `${id}: not in the answer, the old figures stay`)],
      ["/", "/price-index", "/calculator", "/checker", ...FOODS.filter((f) => f.series).map(foodPage)],
    );
  }

  if (task === "ads") {
    const { snapshot: fresh, problems } = await fetchAds(today);
    const { snapshot, doubts } = mergeAds(market.ads, fresh);
    const changed = JSON.stringify(snapshot.items) !== JSON.stringify(market.ads.items);
    if (changed) await saveAds(snapshot);
    const pages = changed ? ["/this-week", "/", ...FOODS.filter((f) => snapshot.items[f.id]?.now).map(foodPage)] : [];
    return done(changed, `${changed ? "new" : "same"} ads, ending ${snapshot.from} to ${snapshot.to}`, [...problems, ...doubts], pages);
  }

  if (task === "lists") {
    const { snapshot, confirmed, moved, problems } = await refreshLists(market.lists, today, LISTS_A_RUN, TIME);
    if (!confirmed.length && !problems.length) return done(false, "every list price was asked for today");
    await saveMarket("lists", snapshot);
    const aisles = new Set(moved.map((id) => `/category/${PRODUCT_BY_ID.get(id)?.category}`));
    return done(confirmed.length > 0, `${confirmed.length} list prices confirmed, ${moved.length} of them changed`, problems, [...moved.map((id) => `/food/${id}`), ...aisles]);
  }

  const { snapshot, asked, unknown } = await refreshAmazon(market.amazon, allAsins(), TIME);
  if (!snapshot) return done(false, "Amazon does not answer price questions for this account yet");
  await saveMarket("amazon", snapshot);
  return done(true, `asked Amazon for ${asked} prices`, unknown.map((asin) => `${asin}: Amazon gives no price for it`));
}
