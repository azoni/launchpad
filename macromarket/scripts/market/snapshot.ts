/**
 * Write the committed price snapshots (src/data/market/*.json): the state the site starts from.
 *   tsx scripts/market/snapshot.ts bls | ads | lists
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fetchAds, mergeAds, type AdsSnapshot } from "../../src/lib/market/ads";
import { fetchBls, joinBls, type BlsSnapshot } from "../../src/lib/market/bls";
import { BLS_SERIES, FOODS, proteinIn } from "../../src/lib/market/foods";
import { refreshLists, type ListSnapshot } from "../../src/lib/market/lists";

const file = (name: string) => `src/data/market/${name}.json`;
const out = (name: string, data: unknown) => {
  writeFileSync(file(name), `${JSON.stringify(data, null, 1)}\n`);
  console.log(`wrote src/data/market/${name}.json`);
};
const perTen = (dollars: number, grams: number) => ((dollars * 100) / grams) * 10;

async function main() {
  const what = process.argv[2];
  const today = new Date();
  if (what === "bls") {
    // an answer holds ten years: what is older stays from the file
    const bls = joinBls(JSON.parse(readFileSync(file("bls"), "utf8")) as BlsSnapshot, await fetchBls(BLS_SERIES, today));
    out("bls", bls);
    console.log("latest", bls.latest, Object.keys(bls.series).length, "of", BLS_SERIES.length, "series");
    for (const food of FOODS.filter((f) => f.series)) {
      const s = bls.series[food.series!];
      const price = s?.prices.at(-1);
      console.log(food.name.padEnd(36), price, price && `${perTen(price, proteinIn(food)).toFixed(1)}¢`);
    }
  } else if (what === "ads") {
    const { snapshot: fresh, problems } = await fetchAds(today);
    const { snapshot, doubts } = mergeAds(JSON.parse(readFileSync(file("ads"), "utf8")) as AdsSnapshot, fresh);
    problems.push(...doubts);
    out("ads", snapshot);
    console.log(snapshot.from, snapshot.to, snapshot.outlets, "stores; problems:", problems.join("; ") || "none");
    for (const food of FOODS.filter((f) => f.ad)) {
      const item = snapshot.items[food.id];
      console.log(
        food.name.padEnd(36),
        item?.now ? `${item.now.price} (${item.now.stores})  ${perTen(item.now.price, proteinIn(food)).toFixed(1)}¢` : "MISSING",
        "last week", item?.lastWeek?.price, "last year", item?.lastYear?.price,
      );
    }
  } else if (what === "lists") {
    // asks every maker's shop once; one that does not answer keeps its price and its date
    const old = JSON.parse(readFileSync(file("lists"), "utf8")) as ListSnapshot;
    const { snapshot, confirmed, moved, problems } = await refreshLists(old, today, Infinity, 90_000);
    if (confirmed.length) out("lists", snapshot);
    for (const id of moved) console.log(id.padEnd(60), old.prices[id].cents, "to", snapshot.prices[id].cents);
    console.log(confirmed.length, "confirmed,", moved.length, "changed; problems:", problems.join("; ") || "none");
  } else throw new Error("say bls, ads or lists");
}
main();
