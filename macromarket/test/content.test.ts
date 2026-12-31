import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { mock, test } from "node:test";
import sharp from "sharp";
import { ARTICLES, articlePath } from "@/articles";
import { middleOf } from "@/articles/figures";
import { thenAndNow } from "@/articles/food-prices-1942-and-now";
import moved from "@/data/moved.json";
import { BEST_KINDS, bestBuy, bestBuys, brandLines } from "@/lib/catalog/bestBuys";
import { CATEGORIES } from "@/lib/catalog/categories";
import { checkData } from "@/lib/catalog/check";
import { compareSlug, PAIRS } from "@/lib/catalog/compare";
import { cardsOf } from "@/lib/catalog/cards";
import { dealLines, FRESH_KNOWN, KNOWN } from "@/lib/catalog/deals";
import { LISTS, rankList } from "@/lib/catalog/lists";
import { PRODUCTS } from "@/lib/catalog/products";
import { siteQuestions } from "@/lib/catalog/questions";
import { rowOf } from "@/lib/catalog/rows";
import { feedEntries } from "@/lib/feed";
import { llmsFullTxt, llmsTxt } from "@/lib/llms";
import { markdownOf } from "@/lib/markdown";
import { FOOD_BY_ID, FOODS } from "@/lib/market/foods";
import { AISLE_PHOTO, foodPhoto, GUIDE_PHOTO, LIST_PHOTO, packPhoto, type Photo, photoUrl } from "@/lib/photos";
import { allPins, type Board, BOARDS, isBoard, pinById, pinsSoFar, plannedPins } from "@/lib/pins";
import { weekPost } from "@/lib/social";
import { HOLES, market, shop, shopAt } from "./helpers";

const pages = new Set([
  ...["/", "/about", "/best", "/blog", "/calculator", "/checker", "/coach", "/compare", "/deals", "/disclosure", "/faq", "/price-index", "/privacy", "/products", "/terms", "/this-week", "/unsubscribe"],
  ...["/price-index/data.csv", "/price-index/ads.csv", "/feed.xml", "/sitemap.xml", "/llms-full.txt"],
  ...PRODUCTS.map((p) => `/food/${p.id}`),
  ...[...shop.byId.keys()].map((id) => `/food/${id}`),
  ...CATEGORIES.map((c) => `/category/${c.slug}`),
  ...LISTS.map((l) => `/best/${l.slug}`),
  ...PAIRS.map((p) => `/compare/${compareSlug(p)}`),
  ...ARTICLES.map(articlePath),
]);

const linksIn = (markdown: string) => [...markdown.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1].replace(/^https:\/\/macromarket[^/]*/, "")).filter((l) => l.startsWith("/"));

test("every guide is whole: texts, figures, sources, links", () => {
  const into = new Map<string, Set<string>>();
  for (const a of ARTICLES) {
    const text = markdownOf(a.Body, { shop });
    assert.ok(text.length > 2500, `${a.slug}: ${text.length} letters`);
    assert.doesNotMatch(`${a.lead(shop)} ${text}`.replace(/\n/g, " ").replace(/ {2,}/g, " "), HOLES, a.slug);
    assert.ok(a.sources.length >= 2, `${a.slug}: sources`);
    assert.ok(a.description.length <= 165, `${a.slug}: description of ${a.description.length} letters`);
    for (const slug of a.more) assert.ok(ARTICLES.some((b) => b.slug === slug), `${a.slug} names ${slug}`);
    for (const link of [...linksIn(text), ...a.more.map((s) => `/blog/${s}`)]) {
      const path = link.split(/[?#]/)[0];
      assert.ok(pages.has(path), `${a.slug} links to ${path}`);
      if (path !== articlePath(a)) into.set(path, (into.get(path) ?? new Set()).add(a.slug));
    }
  }
  for (const a of ARTICLES) assert.ok((into.get(articlePath(a))?.size ?? 0) >= 2, `${a.slug}: fewer than two guides lead there`);
});

test("every guide, list, aisle and plain food has a photo, and brands only their own package", () => {
  const good = (photo: Photo | null | undefined, of: string) => {
    assert.ok(photo, `${of} has no photo`);
    assert.ok(photo.alt.length > 5, `${of}: a photo without words`);
    assert.match(photoUrl(photo, 520), /^(\/photos\/[a-z0-9-]+\.jpg|https:\/\/images\.unsplash\.com\/photo-\d+-[0-9a-f]{12}\?w=520&h=390&.*)$/, of);
  };
  for (const a of ARTICLES) good(GUIDE_PHOTO[a.slug], a.slug);
  for (const l of LISTS) good(LIST_PHOTO[l.slug], l.slug);
  for (const c of CATEGORIES) good(AISLE_PHOTO[c.slug], c.slug);
  for (const f of FOODS) good(foodPhoto(f.id), f.id);
  for (const p of PRODUCTS) {
    const src = packPhoto(p.id);
    if (!src) continue;
    assert.match(src, /^\/photos\/packages\/[a-z0-9-]+\.webp$/, p.id);
    assert.ok(existsSync(join("public", src)), `${p.id}: the photo of its package is missing`);
  }
});

test("what the guide to 1942 claims in words is still true", () => {
  const { rows, of } = thenAndNow(shop);
  const dearer = rows.filter((r) => r.percent > 0).map((r) => r.id);
  assert.deepEqual(dearer.sort(), ["chuck-roast", "round-roast"], "only beef went up");
  const by = (when: "then" | "now") => [...rows].sort((a, b) => a.per10[when] - b.per10[when]).map((r) => r.id);
  assert.equal(by("then").at(-1), "whole-chicken", "chicken was the most expensive protein");
  assert.equal(by("then")[0], "dried-beans");
  assert.equal(by("now")[0], "dried-beans");
  assert.ok(rows.every((r) => r.minutes.now < r.minutes.then), "in work everything became cheaper");
  assert.ok(Math.abs(of("eggs").per10.then / middleOf(shop, "protein-bars") - 1) < 0.12, "eggs then cost about what bars cost now");
  assert.ok(of("whole-chicken").cents / of("round-roast").cents > 0.85, "chicken cost almost as much as steak");
});

test("guides, lists and questions also hold while no ads run", () => {
  for (const s of [shopAt(4), shopAt(40)]) {
    for (const a of ARTICLES) assert.doesNotMatch(`${a.lead(s)} ${markdownOf(a.Body, { shop: s })}`.replace(/\s+/g, " "), HOLES, a.slug);
    for (const l of LISTS) assert.ok(rankList(l, s).length >= 8, l.slug);
    assert.doesNotMatch(`${JSON.stringify(siteQuestions(s))} ${llmsFullTxt(s)}`, /undefined|NaN/);
    assert.equal(weekPost(s), null);
    assert.equal(feedEntries(s).length, ARTICLES.length);
    // a pin about two foods that only the ads have a price for waits until there are new ads
    assert.ok(allPins(s).length >= plannedPins().length - 5);
  }
});

test("a new year starts, and one food has no price in it yet", () => {
  const { series, latest } = market.bls;
  const months = 13 - Number(latest.slice(5));
  for (const missing of ["ground-beef", "chicken-breast", "eggs", "dried-beans"]) {
    const later = Object.fromEntries(
      Object.entries(series).map(([id, s]) => {
        // a series ends with its newest price, so the missing month is not there at all
        const more = Array<number>(id === FOOD_BY_ID[missing].series ? months - 1 : months).fill(s.prices.at(-1)!);
        return [id, { ...s, prices: [...s.prices, ...more] }];
      }),
    );
    const january = shopAt(0, { ...market, bls: { ...market.bls, series: later, latest: `${Number(latest.slice(0, 4)) + 1}-01` } });
    for (const a of ARTICLES) assert.doesNotMatch(`${a.lead(january)} ${markdownOf(a.Body, { shop: january })}`.replace(/\s+/g, " "), HOLES, `${a.slug} without ${missing}`);
    assert.doesNotMatch(`${JSON.stringify(allPins(january))} ${JSON.stringify(siteQuestions(january))}`, /undefined|NaN/, missing);
  }
});

test("moved addresses lead to pages that exist and hide none", () => {
  for (const [from, to] of Object.entries(moved)) {
    assert.ok(pages.has(to), `${from} leads to ${to}`);
    assert.ok(!pages.has(from), `${from} is a page itself`);
  }
});

test("the calendar of pins: every one builds, once, within Pinterest's limits", () => {
  const planned = plannedPins();
  const pins = allPins(shop);
  assert.equal(pins.length, planned.length);
  assert.equal(new Set(pins.map((p) => p.id)).size, pins.length);
  // two for every board on the first day, so that none is empty, then one a day
  const days = pins.map((p) => p.date.getTime());
  const start = pins.filter((p) => p.date.getTime() === days[0]);
  for (const board of Object.keys(BOARDS)) {
    assert.equal(start.filter((p) => p.board === board).length, 2, board);
    assert.ok(BOARDS[board as Board].name.length <= 50 && BOARDS[board as Board].about.length <= 500, board);
  }
  days.slice(start.length).forEach((day, i) => assert.equal(day, days[0] + (i + 1) * 24 * 60 * 60 * 1000, pins[start.length + i].id));
  for (const p of [...pins, pinById(`prices-${shop.market.bls.latest}`, shop)!]) {
    assert.ok(p.title.length <= 100, `${p.id}: title of ${p.title.length} letters`);
    assert.ok(p.description.length > 60 && p.description.length <= 500, `${p.id}: description of ${p.description.length} letters`);
    assert.doesNotMatch(`${p.title} ${p.description} ${JSON.stringify(p.picture)}`, /undefined|NaN|null/, p.id);
    assert.ok(pages.has(p.path), `${p.id} leads to ${p.path}`);
    assert.ok(isBoard(p.board), p.id);
    if (p.picture.form === "table") assert.ok(p.picture.rows.length >= 2 && p.picture.photos.length > 0, p.id);
  }
});

test("the photos among the pins are there, in the size the feed says", async () => {
  for (const { picture } of allPins(shop)) {
    if (picture.form !== "photo") continue;
    const { width, height } = await sharp(`public/photos/pins/${picture.file}`).metadata();
    assert.deepEqual([picture.file, width, height], [picture.file, picture.width, picture.height]);
  }
});

test("Pinterest only sees pins whose day has come", () => {
  const first = plannedPins()[0];
  const before = pinsSoFar(shop, new Date(first.date.getTime() - 1000));
  const after = pinsSoFar(shop, new Date(first.date.getTime() + 1000));
  assert.equal(before.length, 1, "only the one about last month's prices");
  assert.equal(after.length, 1 + 2 * Object.keys(BOARDS).length);
  assert.ok(after.some((p) => p.id === first.id));
});

test("a pin without a price waits, and the others still go out", () => {
  mock.method(console, "error", () => {});
  const isolate = "nutricost-whey-protein-isolate-unflavored";
  const prices = Object.fromEntries(Object.entries(market.lists.prices).map(([id, p]) => [id, { ...p, checked: id === isolate ? "2026-12-30" : "2027-03-01" }]));
  const later = shopAt(0, { ...market, lists: { fetchedAt: "2027-03-01", prices } });
  const all = pinsSoFar(shop, new Date("2027-03-01"));
  const out = pinsSoFar(later, new Date("2027-03-01"));
  const waiting = all.filter((p) => !out.some((o) => o.id === p.id)).map((p) => p.path);
  assert.deepEqual(waiting.sort(), ["/blog/pea-soy-casein-or-whey", "/blog/whey-isolate-or-concentrate"]);
  mock.restoreAll();
});

test("the post of the week is short enough and complete", () => {
  const post = weekPost(shop)!;
  assert.doesNotMatch(post.caption, /undefined|NaN/);
  // a link counts as 23 letters on X
  assert.ok(post.short.replace(/\S+\/this-week/, "x".repeat(23)).length <= 280);
});

test("the files for language models and readers", () => {
  const short = llmsTxt(shop);
  const full = llmsFullTxt(shop);
  assert.match(short, /^# MacroMarket\n\n> /);
  assert.ok(full.length > short.length * 4);
  for (const text of [short, full]) assert.doesNotMatch(text, /undefined|NaN|\[object/);
  for (const link of linksIn(short)) assert.ok(pages.has(link.split(/[?#]/)[0]), link);
  const entries = feedEntries(shop);
  assert.equal(new Set(entries.map((e) => e.guid)).size, entries.length);
  assert.ok(entries.length > ARTICLES.length);
});

test("lists, guides, the price checker and the front page lead to checked Amazon pages", () => {
  const address = /^[A-Z0-9]{10}$/;
  const shopWithoutAds = shopAt(40);
  for (const s of [shop, shopAt(4), shopWithoutAds]) {
    for (const l of LISTS) {
      const rows = rankList(l, s).slice(0, 10).map((i) => rowOf(i, s));
      assert.ok(rows.some((r) => r.asin), `${l.slug}: no way to Amazon among the first ten`);
      for (const r of rows) if (r.asin) assert.match(r.asin, address, r.id);
    }
    for (const a of ARTICLES) {
      if (!a.order) continue;
      const products = a.order.pick(s);
      assert.ok(products.length >= 3 && products.length <= 6, `${a.slug}: ${products.length} products to order`);
      assert.equal(new Set(products.map((p) => p.id)).size, products.length, a.slug);
      for (const p of products) assert.match(rowOf(p, s).asin ?? "", address, `${a.slug}: ${p.id}`);
    }
    // the front page opens with one product of each kind, says how much cheaper it is, and links to its page on Amazon
    const buys = bestBuys(s);
    assert.deepEqual(buys.map((b) => b.item.category), BEST_KINDS);
    for (const { item, url, cheaper } of buys) {
      assert.match(url, /\/dp\/[A-Z0-9]{10}\?tag=/, item.id);
      assert.ok(cheaper > 0 && cheaper < 100, `${item.id}: ${cheaper}%`);
      assert.ok(!/casein/i.test(item.name) && !item.price!.maker!.soldOut, item.id);
    }
    // beside it stand the middle one and brands people know, cheapest first; what the best buy is measured by must be among them
    for (const kind of BEST_KINDS) {
      const lines = brandLines(kind, s);
      assert.ok(lines.length >= 5, `${kind}: ${lines.length} lines`);
      assert.equal(lines[0].id, bestBuy(kind, s)!.item.id, kind);
      assert.equal(lines.filter((l) => l.id === null).length, 1, kind);
      assert.equal(new Set(lines.map((l) => l.name)).size, lines.length, kind);
      assert.deepEqual(lines, lines.toSorted((x, y) => x.per10 - y.per10), kind);
    }
    for (const { kind, ids } of KNOWN) assert.equal(dealLines(s, ids).length, ids.length, kind);
    // the fresh food on the front page has a photo, a price and both links: two rows while there are ads, one without
    const fresh = cardsOf(FRESH_KNOWN.map((id) => s.byId.get(id)!), FRESH_KNOWN.length, "now");
    assert.ok(s === shopWithoutAds ? fresh.length >= 4 : fresh.length === FRESH_KNOWN.length, `${fresh.length} fresh foods`);
    for (const card of fresh) assert.ok(card.amazon && card.wholeFoods && card.cents > 0 && card.note.length > 10, card.id);
    for (const k of checkData(s).kinds) for (const c of k.cheapest) assert.match(c.asin, address, c.id);
  }
  // the guides about groceries have no box with products to order
  assert.deepEqual(ARTICLES.filter((a) => !a.order).map((a) => a.slug).sort(), [
    "food-prices-1942-and-now",
    "good-price-for-protein-powder",
    "protein-prices-ten-years",
    "protein-when-beef-is-expensive",
  ]);
});
