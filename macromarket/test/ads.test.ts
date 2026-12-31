import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeAds, pickAds, type AdsSnapshot } from "@/lib/market/ads";
import type { AdRow } from "@/lib/market/adReport";
import { parseAdReport } from "@/lib/market/adReport";
import { savedReport } from "./helpers";

const find = (rows: AdRow[], want: Partial<AdRow>) => rows.filter((r) => Object.entries(want).every(([k, v]) => r[k as keyof AdRow] === v));

test("the egg report: period, stores and the price of a dozen", () => {
  const report = savedReport("eggs");
  assert.equal(report.from, "2026-12-19");
  assert.equal(report.to, "2026-12-31");
  assert.equal(report.outlets, 25521);
  const [dozen, ...more] = find(report.rows, { item: "Large White, 12", grade: "Conventional" });
  assert.equal(more.length, 0);
  assert.deepEqual(dozen, {
    unit: "Per Carton",
    item: "Large White, 12",
    grade: "Conventional",
    condition: "Fresh",
    now: { stores: 701, price: 1.59 },
    lastWeek: { stores: 554, price: 1.62 },
    lastYear: { stores: 390, price: 2.52 },
  });
});

test("the chicken report: names that wrap, two conditions, missing weeks", () => {
  const { rows } = savedReport("chicken");
  assert.deepEqual(find(rows, { item: "Leg Quarters, 10 Lbs or more", grade: "Conventional", condition: "Fresh" })[0].now, { stores: 394, price: 0.62 });
  assert.equal(find(rows, { item: "Breast, Boneless/Skinless, Thin-Sliced, Regular", grade: "Conventional" })[0].now?.price, 4.37);
  assert.equal(find(rows, { item: "Party Wings, Flats and Drums, Value", grade: "Conventional" })[0].lastWeek?.price, 2.96);
  assert.equal(find(rows, { item: "Leg Quarters, 10 Lbs or more", condition: "Frozen" })[0].now, null);
});

test("the dairy report: another layout, pack sizes as units, no number of stores", () => {
  const report = savedReport("dairy");
  assert.equal(report.outlets, null);
  assert.deepEqual(find(report.rows, { item: "Yogurt, Greek", unit: "32 oz", grade: "Conventional" })[0].now, { stores: 2656, price: 5.57 });
  assert.deepEqual(find(report.rows, { item: "Milk, All Fat Tests", unit: "Gallon", grade: "Conventional" })[0].now, { stores: 3707, price: 2.95 });
});

test("a report without its period is refused", () => {
  assert.throws(() => parseAdReport([[{ x: 1, y: 1, text: "Something else" }]]), /period/);
});

test("the followed foods are picked in their ordinary grade", () => {
  const ads = pickAds({ chicken: savedReport("chicken"), eggs: savedReport("eggs"), dairy: savedReport("dairy") }, "2026-12-30");
  assert.equal(ads.outlets, 25521);
  assert.equal(ads.items["eggs"].now?.price, 1.59);
  assert.equal(ads.items["chicken-breast"].now?.price, 2.23);
  assert.ok(!("pork-chops" in ads.items), "no pork report, no pork");
});

test("a jump by more than three times is not believed, a missing report keeps the old row", () => {
  const item = (price: number) => ({ now: { stores: 100, price }, lastWeek: null, lastYear: null, from: "2026-12-19", to: "2026-12-31" });
  const old: AdsSnapshot = { fetchedAt: "2026-12-23", from: "2026-12-12", to: "2026-12-24", outlets: 1, items: { a: item(1), b: item(2), c: item(3) } };
  const fresh: AdsSnapshot = { ...old, fetchedAt: "2026-12-30", to: "2026-12-31", items: { a: item(3.5), b: item(2.2) } };
  const { snapshot, doubts } = mergeAds(old, fresh);
  assert.equal(snapshot.items.a.now?.price, 1);
  assert.equal(snapshot.items.b.now?.price, 2.2);
  assert.equal(snapshot.items.c.now?.price, 3);
  assert.equal(snapshot.to, "2026-12-31");
  assert.deepEqual(doubts, ["a: 1 to 3.5"]);
  // four weeks later it is still there: then it is the price
  const later = (to: string) => ({ ...fresh, to, items: { a: { ...item(3.6), to } } });
  assert.equal(mergeAds(old, later("2027-01-21")).snapshot.items.a.now?.price, 1);
  assert.equal(mergeAds(old, later("2027-01-28")).snapshot.items.a.now?.price, 3.6);
  assert.equal(mergeAds({ ...old, outlets: 25521 }, { ...fresh, outlets: 0 }).snapshot.outlets, 25521, "the dairy report alone names no stores");
});
