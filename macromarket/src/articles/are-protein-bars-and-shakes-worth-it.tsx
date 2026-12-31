import { CLUBS, clubSales } from "@/lib/catalog/clubs";
import { amountOf } from "@/lib/catalog/portions";
import type { Shop } from "@/lib/catalog/shop";
import type { CategorySlug } from "@/lib/catalog/types";
import { packSize, shortName } from "@/lib/catalog/words";
import { dayName, dollars, grams, inWords, unitPrice } from "@/lib/format";
import { DATA_SOURCES } from "@/lib/sources";
import { calories, listed, plate, portionsOf, toOrder } from "./figures";
import { Go, Rows } from "./parts";
import type { Article } from "./types";

const FOODS = ["eggs", "milk-low-fat", "chicken-breast", "greek-yogurt", "whey", "bar", "shake"];

const cost = (shop: Shop, id: string, protein: number) => {
  const p = portionsOf(shop)[id];
  return (p.cents / p.protein) * protein;
};

/** 20 grams of protein from each food that has a price today, cheapest first */
export const twenty = (shop: Shop) =>
  FOODS.flatMap((id) => portionsOf(shop)[id] ?? [])
    .map((p) => ({ p, cents: cost(shop, p.id, 20), kcal: Math.round((calories(shop, p.id) * 2) / 5) * 5 }))
    .sort((a, b) => a.cents - b.cents);

export const article: Article = {
  slug: "are-protein-bars-and-shakes-worth-it",
  title: "Are protein bars and ready-made shakes worth the money?",
  description:
    "20 grams of protein from a bar, a bottle, a scoop, eggs, yogurt and milk: price and calories side by side. The cheapest bars and shakes, and when they make sense.",
  lead: (shop) =>
    `As a daily habit no, as a stopgap yes. 20 grams of protein cost ${dollars(cost(shop, "bar", 20))} from a bar and ${dollars(cost(shop, "shake", 20))} from a bottle. A scoop of powder brings them for ${dollars(cost(shop, "whey", 20))}, three eggs for ${unitPrice(cost(shop, "eggs", 20))}. You pay for not having to cook, wash up or plan.`,
  published: "2026-12-30",
  updated: "2026-12-30",
  more: ["good-price-for-protein-powder", "is-protein-powder-cheaper-than-eggs-or-chicken", "how-to-read-a-protein-label", "100-grams-of-protein-a-day"],
  order: {
    title: "Bars and shakes that cost the least",
    rule: "Three of each with the lowest list prices in the makers' own shops, one of each brand.",
    pick: (shop) => (["protein-bars", "rtd-shakes"] as const).flatMap((kind) => toOrder(shop, 3, (i) => i.category === kind)),
  },
  sources: [...CLUBS.sources, DATA_SOURCES.averages, DATA_SOURCES.nutrients],
  Body: ({ shop }) => {
    const portions = portionsOf(shop);
    const ways = twenty(shop);
    const own = plate(portions, { whey: 1, "milk-low-fat": 1 });
    const day = cost(shop, "bar", 20) - cost(shop, "eggs", 20);
    const sales = clubSales().filter((s) => s.category === "protein-bars" || s.category === "rtd-shakes");
    const best = (category: CategorySlug) => listed(shop, (i) => i.category === category).slice(0, 5);
    return (
      <>
        <h2>20 grams of protein, {inWords(ways.length)} ways</h2>
        <Rows
          caption="Price and calories of 20 grams of protein from different foods"
          head={["From", "Calories", "Price"]}
          rows={ways.map(({ p, cents, kcal }) => ({
            name: p.name,
            href: p.href,
            note: `about ${amountOf(p.count!, 20)}`,
            cells: [kcal, <b key="c">{dollars(cents)}</b>],
          }))}
          note="Groceries at the average US price. Powder, bars and shakes at the middle of the makers' list prices, with the calories of a typical product."
        />
        <p>
          One bar a day instead of three eggs costs {dollars(day * 30)} more in a month. One bar a week, because the meeting ran late, costs {dollars(day * 4)}.
        </p>

        <h2>Look at the calories of a bar</h2>
        <p>
          A shake is lean: water, milk protein and sweetener. A bar has to hold together and taste of something, and that takes fat, fiber and sugar or sugar alcohols. For 20 grams of protein the
          typical bar brings {Math.round((calories(shop, "bar") * 2) / 5) * 5} calories, the typical shake {Math.round((calories(shop, "shake") * 2) / 5) * 5}. Bars with 10 grams of protein and 200
          calories are granola bars with a better name.
        </p>

        <h2>The best priced bars and shakes</h2>
        <p>By the price of 10 grams of protein, at the list price in the maker's own shop.</p>
        {(["protein-bars", "rtd-shakes"] as const).map((category) => (
          <Rows
            key={category}
            caption={category === "protein-bars" ? "The five cheapest protein bars" : "The five cheapest protein shakes"}
            head={[category === "protein-bars" ? "Bars" : "Shakes", "Protein"]}
            unit="10 g of protein"
            rows={best(category).map((i) => ({
              name: shortName(i),
              href: `/food/${i.id}`,
              note: `${dollars(i.price!.cents)}${packSize(i) ? `, ${packSize(i)}` : ""}`,
              cells: [grams(i.protein)],
              unit: unitPrice(i.price!.per10),
            }))}
          />
        ))}
        <p>
          The full lists: <Go href="/best/cheapest-protein-bars">bars</Go> and <Go href="/best/cheapest-protein-shakes">shakes</Go>.
        </p>

        {sales.length > 0 && (
          <>
            <h2>On sale at the clubs right now</h2>
            <p>Costco and Sam's Club ask far less than the makers do. You need to be a member.</p>
            <Rows
              caption="Protein bars and shakes on sale at Costco and Sam's Club"
              head={["On sale", "Price"]}
              unit="10 g of protein"
              rows={sales.slice(0, 8).map((s) => ({
                name: `${s.brand} ${s.name}`,
                note: `${s.store}, until ${dayName(s.sale.until)}`,
                cells: [dollars(s.sale.cents)],
                unit: unitPrice(s.per10),
              }))}
            />
          </>
        )}

        <h2>When they are worth it</h2>
        <ul>
          <li>
            <b>Instead of a candy bar or a pastry.</b> Those bring sugar and hardly any protein, and at a gas station they are not cheap either.
          </li>
          <li>
            <b>When there is no kitchen.</b> In a car, at an airport, on a hike. Bars keep for months and need no fridge.
          </li>
          <li>
            <b>When you cannot face food.</b> After hard training or with little appetite, drinking is easier than chewing.
          </li>
        </ul>

        <h2>How to pay less</h2>
        <ul>
          <li>
            <b>Make the shake yourself.</b> A scoop of whey in a cup of low-fat milk has {grams(own.protein)} of protein for {dollars(own.cents)}. A bottle with{" "}
            {grams(portions.shake.protein)} costs {dollars(portions.shake.cents)}.
          </li>
          <li>
            <b>Buy the bigger bottle.</b> Shakes with 42 or 45 grams usually cost less per gram than those with 20.
          </li>
          <li>
            <b>Buy the case, and only on sale.</b> A box of bars keeps, so there is no reason to buy one at full price. <Go href="/deals">The deals page</Go> tells you which price is a deal.
          </li>
          <li>
            <b>Keep quick food at home.</b> Cottage cheese, a tub of yogurt, boiled eggs and canned tuna are as fast as a bar.
          </li>
        </ul>
      </>
    );
  },
};
