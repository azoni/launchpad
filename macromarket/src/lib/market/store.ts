import { unstable_cache } from "next/cache";
import adsFile from "@/data/market/ads.json";
import blsFile from "@/data/market/bls.json";
import listsFile from "@/data/market/lists.json";
import { getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { within } from "@/lib/within";
import type { AdsSnapshot } from "./ads";
import type { AmazonSnapshot } from "./amazon";
import type { BlsSnapshot } from "./bls";
import type { ListSnapshot } from "./lists";

/**
 * Every price the site knows. The files in src/data/market are the state it starts from; the
 * daily refresh keeps a newer copy in Firestore. Pages read whichever is newer, so the site also
 * runs with no database at all.
 */
export interface Market {
  bls: BlsSnapshot;
  ads: AdsSnapshot;
  lists: ListSnapshot;
  amazon: AmazonSnapshot | null;
}

export type MarketPart = keyof Market;

export const MARKET_TAG = "market";

/** How long the database may take, in milliseconds. */
const PATIENCE = 6_000;

/** The state in the files. */
export const COMMITTED: Market = {
  bls: blsFile as BlsSnapshot,
  ads: adsFile as AdsSnapshot,
  lists: listsFile as ListSnapshot,
  amazon: null,
};

/** The saved copy, straight from the database. Each part is one document holding its JSON. */
async function readSaved(): Promise<Partial<Market>> {
  const db = getAdminDb();
  if (!db) return {};
  const parts: MarketPart[] = ["bls", "ads", "lists", "amazon"];
  const docs = await within(PATIENCE, db.getAll(...parts.map((part) => db.collection(COLLECTIONS.market).doc(part))));
  return Object.fromEntries(
    docs.flatMap((doc) => {
      const json = doc.data()?.json;
      return typeof json === "string" ? [[doc.id, JSON.parse(json)]] : [];
    }),
  );
}

function newer(saved: Partial<Market>): Market {
  const pick = <T extends { fetchedAt: string }>(a: T, b: T | undefined) => (b && b.fetchedAt >= a.fetchedAt ? b : a);
  return {
    bls: pick(COMMITTED.bls, saved.bls),
    ads: pick(COMMITTED.ads, saved.ads),
    lists: pickLists(saved.lists),
    amazon: saved.amazon ?? null,
  };
}

/** Prices are refreshed a few at a time, so the newer one wins product by product. */
function pickLists(saved: ListSnapshot | undefined): ListSnapshot {
  if (!saved) return COMMITTED.lists;
  const prices = { ...COMMITTED.lists.prices };
  for (const [id, mine] of Object.entries(prices)) {
    const theirs = saved.prices[id];
    // another variant in the file means the product was corrected by hand: the file wins
    if (theirs && theirs.variant === mine.variant && theirs.checked >= mine.checked) prices[id] = theirs;
  }
  return { fetchedAt: saved.fetchedAt > COMMITTED.lists.fetchedAt ? saved.fetchedAt : COMMITTED.lists.fetchedAt, prices };
}

/** Kept until a refresh saves something: in between, pages do not need the database at all. */
const cachedSaved = unstable_cache(readSaved, ["market-saved"], { tags: [MARKET_TAG], revalidate: false });

/** A page lives as long as the shortest-lived thing on it: with this one it is drawn again after a minute. */
const soonAgain = unstable_cache(async () => true, ["market-soon-again"], { revalidate: 60 });

/** For pages. */
export async function getMarket(): Promise<Market> {
  try {
    return newer(await cachedSaved());
  } catch (error) {
    console.error("market prices: the saved copy could not be read, using the committed one:", error);
    await soonAgain().catch(() => {});
    return COMMITTED;
  }
}

/** For the refresh: the newest state, not a cached one. */
export async function getMarketNow(): Promise<Market> {
  return newer(await readSaved());
}

export async function saveMarket<P extends MarketPart>(part: P, data: Market[P]): Promise<boolean> {
  const db = getAdminDb();
  if (!db) return false;
  await within(PATIENCE, db.collection(COLLECTIONS.market).doc(part).set({ json: JSON.stringify(data), savedAt: new Date() }));
  return true;
}

/**
 * Saves the supermarket ads and, in the same step, puts them into the archive of all weeks: over
 * time that is a price history nobody else has.
 */
export async function saveAds(ads: AdsSnapshot): Promise<void> {
  const db = getAdminDb();
  if (!db) return;
  const entry = { json: JSON.stringify(ads), savedAt: new Date() };
  const both = db.batch().set(db.collection(COLLECTIONS.market).doc("ads"), entry).set(db.collection(COLLECTIONS.marketAds).doc(ads.to), entry);
  await within(PATIENCE, both.commit());
}

/** What the last run of each refresh said, for the admin page. */
export interface RunLog {
  at: string;
  changed: boolean;
  note: string;
  problems: string[];
}

const LOG = "log";

/** Never fails the refresh it reports on. */
export async function saveRun(task: string, run: RunLog): Promise<void> {
  const db = getAdminDb();
  if (!db) return;
  const entry = { [task]: { ...run, problems: run.problems.slice(0, 40) } };
  await within(PATIENCE, db.collection(COLLECTIONS.market).doc(LOG).set(entry, { merge: true })).catch((error) => console.error(`the report on ${task} was not saved:`, error));
}

export async function readRuns(): Promise<Record<string, RunLog>> {
  const doc = await getAdminDb()?.collection(COLLECTIONS.market).doc(LOG).get();
  return (doc?.data() ?? {}) as Record<string, RunLog>;
}
