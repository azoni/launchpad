import type { DocumentData, Firestore } from "firebase-admin/firestore";
import MOVED from "@/data/moved.json";
import { CLUBS, clubSales } from "@/lib/catalog/clubs";
import { PRODUCT_BY_ID } from "@/lib/catalog/products";
import { buildShop, weekOf } from "@/lib/catalog/shop";
import { getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS, ITEM_VIEWS_DOC } from "@/lib/firebase/collections";
import { dayName, dayRange, dollars, monthName, unitPrice, usDay } from "@/lib/format";
import { quoteOf } from "@/lib/market/amazon";
import type { RefreshTask } from "@/lib/market/refresh";
import { COMMITTED, getMarketNow, readRuns, type Market, type RunLog } from "@/lib/market/store";
import { BOARDS, feedPath, pinPicture, pinsSoFar, plannedPins, type Board } from "@/lib/pins";
import { absolute, SITE, SOCIALS } from "@/lib/site";
import { weekPost, type WeekPost } from "@/lib/social";
import { within } from "@/lib/within";

/** Something that had to be read from the database. When that failed the page says so: a zero would be a lie. */
export type Read<T> = { ok: true; value: T } | { ok: false; why: string };

export interface Overview {
  at: string;
  /** why the saved prices could not be read: then everything here is worked out from the ones in the files */
  unread: string | null;
  sources: { task: RefreshTask; name: string; shows: string; rhythm: string }[];
  runs: Read<Record<string, RunLog>>;
  clubs: { checked: string; sales: { name: string; price: string; until: string }[]; sources: { name: string; url: string }[] };
  week: WeekPost | null;
  pins: { out: number; planned: number; boards: { name: string; about: string; feed: string }[]; next: { id: string; title: string; day: string; picture: { url: string; width: number; height: number } }[] };
  clicks: Read<{ week: number; month: number; products: Count[]; places: Count[] }>;
  views: Read<Count[]>;
  questions: Read<{ list: { at: string; text: string }[]; cents: number }>;
  subscribers: Read<number>;
  posts: Read<OldPost[]>;
  settings: { name: string; on: boolean; about: string }[];
}

export interface Count {
  name: string;
  path?: string;
  count: number;
}

export interface OldPost {
  title: string;
  status: string;
  day: string;
  body: string;
  /** the guide its address leads to now */
  now: string | null;
}

const PATIENCE = 8_000;

async function read<T>(name: string, work: (db: Firestore) => Promise<T>): Promise<Read<T>> {
  const db = getAdminDb();
  if (!db) return { ok: false, why: "no database is connected" };
  try {
    return { ok: true, value: await within(PATIENCE, work(db)) };
  } catch (error) {
    console.error(`admin, ${name}:`, error);
    return { ok: false, why: error instanceof Error ? error.message : String(error) };
  }
}

const DAY = 24 * 60 * 60 * 1000;
const dayOf = (v: unknown): string => {
  const date = v && typeof (v as { toDate?: unknown }).toDate === "function" ? (v as { toDate(): Date }).toDate() : null;
  return date ? date.toISOString() : "";
};

/** the most frequent first */
function tally(keys: string[], describe: (key: string) => Omit<Count, "count">, most = 15): Count[] {
  const counts = new Map<string, number>();
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, most).map(([key, count]) => ({ ...describe(key), count }));
}

const productNamed = (id: string) => {
  const product = PRODUCT_BY_ID.get(id);
  return product ? { name: product.name, path: `/food/${id}` } : { name: id };
};

const PLACES: Record<string, string> = {
  detail: "product page",
  category: "aisle",
  compare: "comparison",
  collection: "best list",
  deals: "deals page",
  products: "product list",
  guide: "guide",
  coach: "shopping helper",
  home: "front page",
  checker: "price checker",
};

function describeSources(market: Market, now: Date): Overview["sources"] {
  const { bls, ads, lists, amazon } = market;
  const checks = Object.values(lists.prices).map((p) => p.checked).sort();
  const fresh = Object.keys(amazon?.quotes ?? {}).filter((asin) => quoteOf(amazon, asin, now.getTime())).length;
  const running = weekOf(buildShop(market, now.getTime())).running;
  return [
    {
      task: "ads",
      name: "Supermarket ads",
      shows: `${dayRange(ads.from, ads.to)}, ${running ? "running" : "ended, the pages say so and wait for the next"}`,
      rhythm: "The USDA publishes them on Friday during the day, before holidays a day or two earlier.",
    },
    { task: "bls", name: "US average prices", shows: `up to ${monthName(bls.latest)}`, rhythm: "The Bureau of Labor Statistics publishes a month between the 10th and 15th of the next one." },
    { task: "lists", name: "Makers' list prices", shows: `${checks.length} prices, the oldest checked on ${dayName(checks[0])}`, rhythm: "A few at every run, so each comes round every two to three days." },
    {
      task: "amazon",
      name: "Amazon prices",
      shows: fresh ? `${fresh} prices from today` : "none, so the buttons say “See today's price on Amazon”",
      rhythm: "Amazon opens its price service after ten sales in thirty days. Until then it refuses.",
    },
  ];
}

export async function overview(now = new Date()): Promise<Overview> {
  const since = new Date(now.getTime() - 30 * DAY);
  const [saved, runs, clicks, views, questions, subscribers, posts] = await Promise.all([
    read("prices", () => getMarketNow()),
    read("runs", () => readRuns()),
    read("clicks", async (db) => {
      const found = await db.collection(COLLECTIONS.affiliateClicks).where("ts", ">=", since).orderBy("ts", "desc").limit(2000).get();
      const rows = found.docs.map((d) => d.data());
      const week = new Date(now.getTime() - 7 * DAY).toISOString();
      return {
        week: rows.filter((r) => dayOf(r.ts) >= week).length,
        month: rows.length,
        products: tally(rows.map((r) => String(r.slug)), productNamed),
        places: tally(rows.map((r) => String(r.source ?? "unknown")), (key) => ({ name: PLACES[key] ?? key })),
      };
    }),
    read("views", async (db) => {
      const counts = ((await db.doc(ITEM_VIEWS_DOC).get()).data()?.counts ?? {}) as Record<string, number>;
      return Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 15)
        .map(([id, count]) => ({ ...productNamed(id), count }));
    }),
    read("questions", async (db) => {
      const found = await db.collection(COLLECTIONS.chatLogs).orderBy("ts", "desc").limit(100).get();
      const rows = found.docs.map((d) => d.data());
      return {
        list: rows.slice(0, 30).map((r) => ({ at: dayOf(r.ts), text: String(r.prompt ?? "") })),
        cents: rows.reduce((sum, r) => sum + (Number(r.costUSD) || 0), 0) * 100,
      };
    }),
    read("subscribers", async (db) => (await db.collection(COLLECTIONS.subscribers).select().limit(5000).get()).size),
    read("posts", async (db) => {
      const found = await db.collection(COLLECTIONS.posts).limit(300).get();
      const moved = MOVED as Record<string, string>;
      return found.docs
        .map((d) => ({ id: d.id, ...(d.data() as DocumentData) }) as DocumentData & { id: string })
        .map((d) => ({
          title: String(d.title ?? d.id),
          status: d.status === "published" ? "was online" : "draft",
          day: dayOf(d.publishedAt) || dayOf(d.updatedAt) || dayOf(d.createdAt),
          body: String(d.body ?? ""),
          now: moved[`/blog/${d.id}`] ?? null,
        }))
        .sort((a, b) => b.day.localeCompare(a.day));
    }),
  ]);

  const market = saved.ok ? saved.value : COMMITTED;
  const shop = buildShop(market, now.getTime());
  const planned = plannedPins();
  const env = process.env;
  return {
    at: now.toISOString(),
    unread: saved.ok ? null : saved.why,
    sources: describeSources(market, now),
    runs,
    clubs: {
      checked: CLUBS.checked,
      sales: clubSales(usDay(now)).map((s) => ({
        name: `${s.brand} ${s.name}, ${s.store}`,
        price: `${dollars(s.sale.cents)}, ${unitPrice(s.per10)} for 10 g of protein`,
        until: s.sale.until,
      })),
      sources: CLUBS.sources,
    },
    week: weekPost(shop),
    pins: {
      out: pinsSoFar(shop, now).length,
      planned: planned.length,
      boards: (Object.keys(BOARDS) as Board[]).map((b) => ({ ...BOARDS[b], feed: absolute(feedPath(b)) })),
      next: planned
        .filter((p) => p.date > now)
        .flatMap((p) => p.pin(shop) ?? [])
        .slice(0, 4)
        .map((pin) => ({ id: pin.id, title: pin.title, day: pin.date.toISOString(), picture: pinPicture(pin) })),
    },
    clicks,
    views,
    questions,
    subscribers,
    posts,
    settings: [
      { name: "Database", on: Boolean(getAdminDb()), about: "keeps new prices, clicks and questions" },
      { name: "Shopping helper", on: Boolean(env.ANTHROPIC_API_KEY), about: "answers questions on /coach" },
      { name: "Amazon price service", on: Boolean(env.AMAZON_CLIENT_ID && env.AMAZON_CLIENT_SECRET && env.AMAZON_LIVE_PRICING === "1"), about: "asked every day, refused until ten sales in thirty days" },
      { name: "Own domain", on: !SITE.url.endsWith(".netlify.app"), about: SITE.url.replace(/^https:\/\//, "") },
      { name: "Google Search Console", on: Boolean(env.GOOGLE_SITE_VERIFICATION), about: "the tag that proves the site is ours" },
      { name: "Bing Webmaster Tools", on: Boolean(env.BING_SITE_VERIFICATION), about: "DuckDuckGo takes its results from there too" },
      { name: "Pinterest", on: Boolean(env.PINTEREST_SITE_VERIFICATION), about: "needed before Pinterest reads the feeds of the boards" },
      ...["Instagram", "Pinterest", "X", "Facebook"].map((name) => ({ name: `${name} link`, on: SOCIALS.some((s) => s.name === name), about: "shown at the bottom of every page once it is set" })),
    ],
  };
}
