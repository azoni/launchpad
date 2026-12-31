import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { afterEach, mock, test } from "node:test";
import { guard } from "@/lib/access";
import { amazonLink } from "@/lib/catalog/order";
import { refreshLists, type ListPrice, type ListSnapshot } from "@/lib/market/lists";
import { quoteOf, refreshAmazon } from "@/lib/market/amazon";
import { A_DAY, allow } from "@/lib/rateLimit";
import { within } from "@/lib/within";
import { shop } from "./helpers";

afterEach(() => mock.restoreAll());

const price = (host: string, cents: number, checked: string, more: Partial<ListPrice> = {}): ListPrice => ({ host, handle: "x", variant: 1, cents, was: null, soldOut: false, checked, ...more });
const answer = (variants: unknown[], status = 200) => new Response(JSON.stringify({ variants }), { status });

test("makers' prices: confirmed, moved, not believed, no answer", async () => {
  const old: ListSnapshot = {
    fetchedAt: "2026-12-30",
    prices: {
      same: price("a.com", 1000, "2026-12-28"),
      moved: price("b.com", 1000, "2026-12-28"),
      wild: price("c.com", 1000, "2026-12-28"),
      silent: price("d.com", 1000, "2026-12-28"),
      today: price("e.com", 1000, "2027-01-02"),
    },
  };
  const asked: string[] = [];
  mock.method(globalThis, "fetch", async (url: string) => {
    asked.push(new URL(url).host);
    if (url.includes("a.com")) return answer([{ id: 1, price: 1000, compare_at_price: null, available: true }]);
    if (url.includes("b.com")) return answer([{ id: 1, price: 900, compare_at_price: 1000, available: true }]);
    if (url.includes("c.com")) return answer([{ id: 1, price: 90, compare_at_price: null, available: true }]);
    return answer([], 429);
  });
  // nine in the evening in New York: there it is still January 2
  const { snapshot, confirmed, moved, problems } = await refreshLists(old, new Date("2027-01-03T02:00:00Z"), 10, 5000);
  assert.deepEqual(asked.sort(), ["a.com", "b.com", "c.com", "d.com"], "the price checked today is left alone");
  assert.deepEqual(confirmed.sort(), ["moved", "same"]);
  assert.deepEqual(moved, ["moved"]);
  assert.equal(problems.length, 2);
  assert.equal(snapshot.fetchedAt, "2027-01-02");
  assert.equal(snapshot.prices.moved.cents, 900);
  assert.equal(snapshot.prices.moved.was, 1000);
  assert.equal(snapshot.prices.moved.since, "2027-01-02");
  assert.equal(snapshot.prices.same.checked, "2027-01-02");
  assert.equal(snapshot.prices.wild.cents, 1000);
  assert.equal(snapshot.prices.silent.checked, "2026-12-28");
  assert.equal(snapshot.prices.silent.tried, "2027-01-02", "it goes to the end of the queue");
});

test("when no shop answers, the old prices keep their date", async () => {
  mock.method(globalThis, "fetch", async () => {
    throw new Error("offline");
  });
  const old: ListSnapshot = { fetchedAt: "2026-12-30", prices: { a: price("a.com", 1000, "2026-12-28") } };
  const { snapshot } = await refreshLists(old, new Date("2027-01-02T15:00:00Z"), 10, 5000);
  assert.equal(snapshot.fetchedAt, "2026-12-30");
});

test("an Amazon price counts for a day and no longer", () => {
  const at = "2027-01-02T12:00:00Z";
  const snapshot = { fetchedAt: at, quotes: { B000: { cents: 1999, list: null, at } } };
  assert.equal(quoteOf(snapshot, "B000", Date.parse(at) + 23 * 3_600_000)?.cents, 1999);
  assert.equal(quoteOf(snapshot, "B000", Date.parse(at) + 25 * 3_600_000), null);
  assert.equal(quoteOf(null, "B000", 0), null);
});

test("product numbers Amazon no longer knows do not hold up the others", async () => {
  Object.assign(process.env, { AMAZON_CLIENT_ID: "x", AMAZON_CLIENT_SECRET: "x" });
  const dead = Array.from({ length: 10 }, (_, i) => `DEAD${i}`);
  let open = true;
  mock.method(globalThis, "fetch", async (url: string, init: { body: string }) => {
    if (url.includes("/token")) return Response.json({ access_token: "x", expires_in: 3600 });
    if (!open) return new Response("{}", { status: 403 });
    const ids = (JSON.parse(init.body) as { itemIds: string[] }).itemIds.filter((id) => !dead.includes(id));
    return Response.json({ itemsResult: { items: ids.map((asin) => ({ asin, offersV2: { listings: [{ price: { money: { amount: 19.99, currency: "USD" } } }] } })) } });
  });
  const first = await refreshAmazon(null, [...dead, "ALIVE"], 5000);
  assert.equal(first.snapshot?.quotes.ALIVE?.cents, 1999);
  assert.deepEqual(first.unknown, dead);
  assert.equal(Object.keys(first.snapshot!.asked!).length, 11, "the dead ones go to the end of the queue too");
  open = false;
  assert.equal((await refreshAmazon(first.snapshot, ["ALIVE"], 5000)).snapshot, null, "a refusal is no answer");
  delete process.env.AMAZON_CLIENT_ID;
});

test("work that takes too long counts as failed", async () => {
  assert.equal(await within(1000, Promise.resolve(1)), 1);
  await assert.rejects(within(20, new Promise(() => {})), /in time/);
  await assert.rejects(within(1000, Promise.reject(new Error("refused"))), /refused/);
});

test("everything one can order has a link with our tag; store brands and old products get none", () => {
  let wholeFoods = 0;
  for (const i of shop.byId.values()) {
    const link = amazonLink(i);
    if (i.gone || i.soldAt) {
      assert.equal(link, null, i.id);
      continue;
    }
    assert.ok(link, `${i.id} has no way to Amazon`);
    for (const url of [link.url, link.wholeFoods]) if (url) assert.equal(new URL(url).searchParams.get("tag"), "macromarket-20", i.id);
    if (link.exact) assert.equal(link.words, null, i.id);
    // two to nine plain words: no brackets, commas or pack sizes in ounces that would spoil a search
    else assert.match(link.words!, /^[\p{L}\d][\p{L}\d%+'. -]{3,75}$/u, i.id);
    if (!link.wholeFoods) continue;
    wholeFoods++;
    assert.equal(i.brand, null, `${i.id}: Whole Foods is for plain foods`);
    assert.equal(new URL(link.wholeFoods).searchParams.get("i"), "wholefoods", i.id);
  }
  assert.equal(wholeFoods, 27, "a food on the Whole Foods list is not in the catalog");
  const breast = amazonLink(shop.byId.get("chicken-breast-boneless-skinless")!)!;
  assert.deepEqual([breast.exact, breast.fresh, breast.words], [false, true, "boneless skinless chicken breast"]);
});

test("the admin routes open for the key in the header only", () => {
  process.env.ADMIN_KEY = "test-key";
  const ask = (headers: Record<string, string>, ip: string) => guard(new Request("https://x.test/api/admin/overview?key=test-key", { headers: { "x-nf-client-connection-ip": ip, ...headers } }));
  assert.equal(ask({ authorization: "Bearer test-key" }, "1"), null);
  assert.equal(ask({}, "1")?.status, 401);
  assert.equal(ask({ authorization: "Bearer wrong" }, "1")?.status, 401);
  for (let i = 0; i < 12; i++) ask({ authorization: "Bearer wrong" }, "2");
  assert.equal(ask({ authorization: "Bearer wrong" }, "2")?.status, 429);
  delete process.env.ADMIN_KEY;
  assert.equal(ask({ authorization: "Bearer undefined" }, "3")?.status, 401, "without a key on the server nobody gets in");
});

test("no key is meant for the browser", () => {
  const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f));
  assert.ok(files.length > 100);
  for (const file of files) assert.doesNotMatch(readFileSync(`src/${file}`, "utf8"), /NEXT_PUBLIC_\w*(MCP|ADMIN|SECRET|SERVICE)/, file);
});

test("a visitor's limit ends with its minute", () => {
  mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
  assert.ok(allow("a", 2) && allow("a", 2));
  assert.equal(allow("a", 2), false);
  assert.ok(allow("b", 2));
  assert.ok(allow("c", 1, A_DAY));
  mock.timers.tick(61_000);
  assert.ok(allow("a", 2));
  assert.equal(allow("c", 1, A_DAY), false, "a limit for the day outlives the minute");
  mock.timers.tick(A_DAY);
  assert.ok(allow("c", 1, A_DAY));
  mock.timers.reset();
});
