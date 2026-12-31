import assert from "node:assert/strict";
import { test } from "node:test";
import { joinBls, monthAt, monthIndex, parseBls, pointsOf, priceBack } from "@/lib/market/bls";
import { BESIDES, BLS_SERIES } from "@/lib/market/foods";
import { PRODUCTS } from "@/lib/catalog/products";
import { perOne } from "@/lib/catalog/prices";
import { averagesOf, weekOf } from "@/lib/catalog/shop";
import { market, shop, shopAt } from "./helpers";

test("the averages of the Bureau: gaps stay gaps, the newest month is found", () => {
  const row = (year: string, period: string, value: string) => ({ year, period, value });
  const bls = parseBls(
    {
      status: "REQUEST_SUCCEEDED",
      Results: {
        series: [
          { seriesID: "APU1", data: [row("2025", "M11", "2.10"), row("2025", "M10", "-"), row("2025", "M09", "2.00"), row("2025", "M13", "9")] },
          { seriesID: "APU2", data: [] },
          { seriesID: BESIDES.pay, data: [row("2025", "M12", "30.10")] },
        ],
      },
    },
    "2025-12-15",
  );
  assert.deepEqual(bls.series, { APU1: { first: "2025-09", prices: [2, null, 2.1] }, [BESIDES.pay]: { first: "2025-12", prices: [30.1] } });
  assert.equal(bls.latest, "2025-11", "the pay of December does not make December's prices known");
  assert.deepEqual(priceBack(bls.series.APU1, 1), { month: "2025-10", price: null });
  assert.equal(pointsOf(bls.series.APU1).length, 2);
  assert.throws(() => parseBls({ status: "REQUEST_NOT_PROCESSED", message: ["limit"] }, ""), /limit/);
  assert.ok(BLS_SERIES.length <= 25, "the Bureau answers 25 series in one question");
});

test("a new answer of the Bureau never shortens the history", () => {
  const old = { fetchedAt: "2026-12-30", latest: "2026-11", series: { a: { first: "2017-01", prices: [1, 2, 3] }, b: { first: "2017-01", prices: [5] } } };
  const fresh = { fetchedAt: "2027-01-13", latest: "2026-12", series: { a: { first: "2017-02", prices: [2.5, null, 4] }, c: { first: "2026-12", prices: [9] } } };
  const joined = joinBls(old, fresh);
  assert.deepEqual(joined.series.a, { first: "2017-01", prices: [1, 2.5, 3, 4] }, "older months stay, corrected ones are taken over");
  assert.deepEqual(joined.series.b, old.series.b, "a series missing from the answer stays");
  assert.deepEqual(joined.series.c, fresh.series.c);
  assert.equal(joined.latest, "2026-12");

  // January: the Bureau answers from 2018 on, with one month more
  const later = Object.fromEntries(
    Object.entries(market.bls.series).map(([id, s]) => {
      const cut = Math.max(0, monthIndex("2018-01") - monthIndex(s.first));
      return [id, { first: monthAt(monthIndex(s.first) + cut), prices: [...s.prices.slice(cut), s.prices.at(-1)!] }];
    }),
  );
  const january = joinBls(market.bls, { fetchedAt: "2027-01-13", latest: "2026-12", series: later });
  for (const [id, s] of Object.entries(january.series)) assert.deepEqual([s.first, s.prices.length], [market.bls.series[id].first, market.bls.series[id].prices.length + 1], id);
});

test("supermarket ads run, end and are forgotten", () => {
  assert.equal(weekOf(shopAt(0)).running, true);
  assert.equal(weekOf(shopAt(2)).running, true);
  const ended = weekOf(shopAt(3));
  assert.equal(ended.running, false);
  assert.ok(ended.lines.length > 10);
  assert.ok(ended.lines.every((l) => l.item.ad!.over));
  assert.equal(shopAt(3).byId.get("large-eggs-dozen")!.ad, null, "an ended ad is not this week's price");
  assert.equal(weekOf(shopAt(36)).lines.length, 0);
});

test("a food that only the ads know keeps a price while no ads run", () => {
  const only = shopAt(3).items.filter((i) => i.price?.kind === "ads");
  assert.ok(only.length > 0);
  assert.ok(only.every((i) => i.price!.over));
});

test("the price of a bag of two pounds is twice the price of a pound", () => {
  const { price } = shop.byId.get("black-beans-dry-2lb")!;
  assert.equal(price!.units, 2);
  assert.equal(Math.round(perOne(price!) * 2), Math.round(price!.cents));
});

test("a maker's price that nobody could confirm for long is dropped", () => {
  const [id, entry] = Object.entries(market.lists.prices)[0];
  const old = { ...market, lists: { fetchedAt: "2027-03-01", prices: { [id]: { ...entry, checked: "2026-12-30" } } } };
  assert.equal(shopAt(0, old).byId.get(id)!.price, null);
  const fresh = { ...old, lists: { ...old.lists, fetchedAt: "2027-01-20" } };
  assert.equal(shopAt(0, fresh).byId.get(id)!.price?.kind, "maker");
});

test("an aisle whose shops nearly all fall silent keeps its last prices", () => {
  const whey = shop.items.filter((i) => i.category === "whey-protein" && i.price?.kind === "maker").map((i) => i.id);
  /** the shop on March 1, when only the first `answering` of the whey prices were confirmed lately */
  const with_ = (answering: number) => {
    const silent = new Set(whey.slice(answering));
    const prices = Object.fromEntries(Object.entries(market.lists.prices).map(([id, p]) => [id, { ...p, checked: silent.has(id) ? "2026-12-30" : "2027-03-01" }]));
    return shopAt(0, { ...market, lists: { fetchedAt: "2027-03-01", prices } });
  };
  const priced = (answering: number) => with_(answering).items.filter((i) => whey.includes(i.id) && i.price).length;
  assert.equal(priced(8), 8, "enough are left: the silent ones are dropped");
  assert.equal(priced(3), whey.length, "too few are left: the last known ones stay");
  assert.ok(with_(0).yardsticks["whey-protein"]);
});

test("every product has sensible figures", () => {
  const ids = new Set<string>();
  for (const p of PRODUCTS) {
    assert.ok(!ids.has(p.id), `${p.id} is there twice`);
    ids.add(p.id);
    assert.ok(p.protein > 0 && p.protein < 80, `${p.id}: ${p.protein} g in a serving`);
    if (p.kcal != null) assert.ok(p.kcal >= p.protein * 3.2, `${p.id}: ${p.kcal} calories cannot hold ${p.protein} g of protein`);
  }
});

test("prices are sorted, positive and in a believable range", () => {
  const priced = shop.items.filter((i) => i.price);
  assert.ok(priced.length > 120);
  priced.forEach((i, n) => {
    assert.ok(i.price!.per10 > 5 && i.price!.per10 < 700, `${i.id}: ${i.price!.per10}`);
    if (n) assert.ok(priced[n - 1].price!.per10 <= i.price!.per10);
  });
  assert.ok(shop.items.every((i) => !i.gone));
  assert.ok(averagesOf(shop).every((i) => !i.price!.food!.grain));
});
