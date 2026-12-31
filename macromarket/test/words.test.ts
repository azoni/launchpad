import assert from "node:assert/strict";
import { test } from "node:test";
import { compareSlug, pairAnswer, pairItems, pairNames, pairQuestion, PAIRS, worthFinding } from "@/lib/catalog/compare";
import { facts, findProducts } from "@/lib/catalog/find";
import { fullName } from "@/lib/catalog/products";
import { describe, perUnit, plural, said, spoken } from "@/lib/catalog/words";
import { titleThatFits } from "@/lib/seo";
import { HOLES, shop, shopAt } from "./helpers";

const item = (id: string) => shop.byId.get(id)!;

test("names in a sentence", () => {
  assert.equal(spoken(item("chicken-breast-boneless-skinless"), false), "boneless chicken breast");
  assert.equal(said(item("black-beans-dry-2lb")), "dried beans");
  assert.equal(said(item("quest-protein-bars-chocolate-chip")), "Quest Protein Bars");
  assert.equal(perUnit(402, "a pound"), "$4.02 a pound");
  assert.equal(perUnit(557, "a 32 oz tub"), "$5.57 for a 32 oz tub");
  assert.ok(plural("large eggs") && plural("Quest Protein Bars") && !plural("whole milk"));
});

test("no name says a word twice in a row", () => {
  for (const i of shop.byId.values()) assert.doesNotMatch(fullName(i), /\b(\w{3,}) \1\b/i, i.id);
});

test("every product can be described, also when no ads run", () => {
  for (const s of [shop, shopAt(4), shopAt(40)]) for (const i of s.byId.values()) assert.doesNotMatch(describe(i, s), HOLES, i.id);
});

test("two products of a comparison never have the same name, and no two pages the same title", () => {
  const titles = new Map<string, string>();
  for (const pair of PAIRS) {
    const both = pairItems(shop, pair);
    assert.ok(both, compareSlug(pair));
    const [a, b] = pairNames(both);
    assert.notEqual(a, b, compareSlug(pair));
    assert.doesNotMatch(`${pairQuestion(both)} ${pairAnswer(both)}`, HOLES);
    if (!worthFinding(pair, both, shop)) continue;
    const title = [a, b].sort().join(" vs ");
    assert.ok(!titles.has(title), `${compareSlug(pair)} and ${titles.get(title)}`);
    titles.set(title, compareSlug(pair));
  }
  assert.ok(titles.size >= 17);
});

test("the shopping helper finds what is asked for", () => {
  const ids = (wish: Parameters<typeof findProducts>[1]) => findProducts(shop, wish).map((i) => i.id);
  assert.ok(ids({ words: "eggs" }).includes("large-eggs-dozen"));
  assert.ok(findProducts(shop, { diet: "vegan", count: 12 }).every((i) => i.diet.includes("vegan")));
  assert.ok(findProducts(shop, { most: 40 }).every((i) => Math.min(i.price?.per10 ?? Infinity, i.ad?.per10 ?? Infinity) <= 40));
  assert.ok(findProducts(shop, { week: true }).every((i) => i.ad));
  assert.equal(findProducts(shopAt(4), { week: true }).length, 0);
  assert.ok(findProducts(shop, {}).every((i) => !i.price?.food?.grain), "flour is no answer to “cheap protein”");
  assert.equal(ids({ words: "xyzzy" }).length, 0);
  assert.ok(ids({ count: 99 }).length <= 12);
  for (const i of shop.items.slice(0, 60)) assert.doesNotMatch(JSON.stringify(facts(i, shop)), /NaN|undefined/);
});

test("a title is the first wording that fits", () => {
  assert.equal(titleThatFits("a".repeat(80), "short enough"), "short enough");
  assert.equal(titleThatFits("a".repeat(80), "b".repeat(70)), "b".repeat(70));
});
