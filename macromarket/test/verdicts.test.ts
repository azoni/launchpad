import assert from "node:assert/strict";
import { test } from "node:test";
import { CLUBS, clubSales, dealPrice, roundDown } from "@/lib/catalog/clubs";
import { amountOf, fillDay, PRESETS, type PresetId } from "@/lib/catalog/portions";
import { dayData } from "@/lib/catalog/day";
import { judge, judgeFood, quantile } from "@/lib/catalog/yardstick";
import { payAtMost } from "@/lib/catalog/words";
import { GOALS, gramsFor } from "@/lib/nutrition";
import { shop } from "./helpers";

test("the middle and the edges of a list of prices", () => {
  assert.equal(quantile([1, 2, 3], 0.5), 2);
  assert.equal(quantile([1, 2, 3, 4], 0.5), 2.5);
  assert.equal(quantile([1, 2, 3], 0), 1);
  assert.equal(quantile([1, 2, 3], 1), 3);
});

test("a price that prints like the limit gets the better word", () => {
  const y = { great: 44.4, good: 70.4, usual: 81 };
  assert.equal(judge(44.49, y), "great");
  assert.equal(judge(44.6, y), "good");
  assert.equal(judge(81.4, y), "usual");
  assert.equal(judge(82, y), "high");
});

test("plain food is judged against its average and this week's ads", () => {
  assert.equal(judgeFood(160, 230, 159), "great");
  assert.equal(judgeFood(200, 230, 159), "good");
  assert.equal(judgeFood(230, 230, 159), "usual");
  assert.equal(judgeFood(270, 230, 159), "high");
  assert.equal(judgeFood(230, null, 159), "usual");
});

test("the limits of every kind go up from great to usual", () => {
  const all = Object.values(shop.yardsticks);
  assert.ok(all.length >= 5);
  for (const y of all) assert.ok(y.great <= y.good && y.good < y.usual, y.category);
});

test("a deal is at least a tenth below the maker's own price", () => {
  for (const item of shop.items) {
    const deal = dealPrice(item);
    if (deal && item.price?.kind === "maker") assert.ok(deal <= ((item.price.per10 * item.total) / 10) * 0.9 + 1, item.id);
    const most = payAtMost(item, shop);
    if (most) assert.ok(most.cents > 0, item.id);
  }
  assert.equal(roundDown(12399), 12300);
  assert.equal(roundDown(999.9), 999);
});

test("a club sale shows on its days only", () => {
  const item = CLUBS.items.find((i) => i.sale)!;
  const names = (day: string) => clubSales(day).map((s) => s.name);
  assert.ok(names(item.sale!.from).includes(item.name));
  assert.ok(names(item.sale!.until).includes(item.name));
  const after = new Date(Date.parse(item.sale!.until) + 86_400_000).toISOString().slice(0, 10);
  assert.ok(!names(after).includes(item.name));
  for (const i of CLUBS.items) if (i.sale) assert.ok(i.sale.cents < i.usual && i.sale.from <= i.sale.until, i.name);
});

test("a day of food comes close to the grams asked for", () => {
  const { portions } = dayData(shop);
  for (const preset of Object.keys(PRESETS) as PresetId[]) {
    for (let target = 60; target <= 180; target += 5) {
      const day = fillDay(preset, portions, target);
      const sum = Object.entries(day).reduce((s, [id, n]) => s + portions.find((p) => p.id === id)!.protein * n, 0);
      assert.ok(sum >= target - 12 && sum <= target + 12.5, `${preset}, ${target} g: ${sum.toFixed(1)}`);
    }
  }
});

test("amounts the way people say them", () => {
  const eggs = { protein: 6.3, one: "egg", many: "eggs", step: 1 };
  const meat = { protein: 6, one: "oz, raw", many: "oz, raw", step: 1 };
  const bottle = { protein: 30, one: "bottle", many: "bottles", step: 0.5 };
  assert.equal(amountOf(eggs, 95), "15 eggs");
  assert.equal(amountOf(eggs, 5), "1 egg");
  assert.equal(amountOf(meat, 114), "1 lb 3 oz, raw");
  assert.equal(amountOf(bottle, 105), "3½ bottles");
  assert.equal(amountOf(bottle, 10), "½ bottle");
});

test("the goals stay inside what the guidelines say", () => {
  for (const goal of GOALS) {
    const { low, high } = gramsFor(180, goal);
    assert.ok(low <= high && low > 50 && high < 220, goal.id);
  }
});
