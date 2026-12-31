import { shortName } from "@/lib/catalog/words";
import { dayName, dollars, unitPrice } from "@/lib/format";
import { DATA_SOURCES } from "@/lib/sources";
import { costs, foodLine, type FoodLine, isPowder, listed, middleOf, per10In, plate, portionsOf, powderKind, saleOf, toOrder, usual } from "./figures";
import { Go, Rows, Src } from "./parts";
import type { Article } from "./types";

const COSTCO_2026 = "https://slickdeals.net/f/18965932-costco-january-2026-coupon-book-12-22-25-to-1-19-26";

/** What 30 g of protein are, to eat every day. */
const DAILY: { food: string; amount: string }[] = [
  { food: "dried-beans", amount: "2 cups, cooked" },
  { food: "eggs", amount: "5 eggs" },
  { food: "milk-low-fat", amount: "3¾ cups" },
  { food: "chicken-breast", amount: "5 oz, raw" },
  { food: "ground-beef", amount: "6 oz, raw" },
];

export const article: Article = {
  slug: "is-protein-powder-cheaper-than-eggs-or-chicken",
  title: "Is protein powder cheaper than eggs or chicken?",
  description:
    "Eggs, chicken breast, milk, beans and whey side by side, by what 10 grams of protein cost today. When powder wins, and what 30 grams a day cost in a month.",
  lead: (shop) => {
    const eggs = usual(shop, "eggs");
    const breast = usual(shop, "chicken-breast");
    const whey = middleOf(shop, "whey-protein");
    const sale = saleOf("whey-protein");
    const answer = whey > Math.max(eggs, breast) ? "Right now it is not." : whey > Math.min(eggs, breast) ? "It lies between the two." : "Right now it is.";
    const best = !sale
      ? ""
      : ` The best sale we know of, ${sale.brand} at ${sale.store}, comes to ${unitPrice(sale.per10)}: ${
          sale.per10 < Math.min(eggs, breast) ? "less than both." : sale.per10 > Math.max(eggs, breast) ? "still more than both." : eggs < breast ? "less than chicken, more than eggs." : "less than eggs, more than chicken."
        }`;
    return `${answer} 10 grams of protein cost ${unitPrice(eggs)} from eggs, ${unitPrice(breast)} from chicken breast and ${unitPrice(whey)} from whey powder at an ordinary list price.${best}`;
  },
  published: "2026-12-30",
  updated: "2026-12-30",
  more: ["why-is-protein-powder-so-expensive", "most-protein-for-a-dollar", "good-price-for-protein-powder", "are-protein-bars-and-shakes-worth-it"],
  order: {
    title: "The powders that come closest to groceries",
    rule: "The lowest list prices in the makers' own shops, one powder of each brand.",
    pick: (shop) => toOrder(shop, 5, isPowder),
  },
  sources: [
    DATA_SOURCES.averages,
    DATA_SOURCES.nutrients,
    { name: "Slickdeals: Costco's coupon book, December 22, 2025 to January 19, 2026", url: COSTCO_2026 },
  ],
  Body: ({ shop }) => {
    const whey = middleOf(shop, "whey-protein");
    const cheapest = listed(shop, (i) => powderKind(i) === "whey" || powderKind(i) === "isolate")[0];
    const pea = listed(shop, (i) => powderKind(i) === "pea")[0];
    const sale = saleOf("whey-protein");
    const lines: (Pick<FoodLine, "name" | "href" | "price" | "per10"> & { note?: string })[] = [
      ...["dried-beans", "eggs", "milk-low-fat", "whole-chicken", "chicken-breast", "pork-chops", "ground-beef"].flatMap((id) => foodLine(shop, id) ?? []),
      { name: "Whey powder, an ordinary one", href: "/category/whey-protein", note: "half of them cost less", price: `${costs(750, whey)} for 30 scoops`, per10: whey },
      ...(cheapest ? [{ name: shortName(cheapest), href: `/food/${cheapest.id}`, note: "the cheapest whey at list price", price: dollars(cheapest.price!.cents), per10: cheapest.price!.per10 }] : []),
      ...(pea ? [{ name: shortName(pea), href: `/food/${pea.id}`, note: "the cheapest plant powder", price: dollars(pea.price!.cents), per10: pea.price!.per10 }] : []),
      ...(sale ? [{ name: `${sale.brand}, on sale`, href: "/deals", note: `${sale.store}, until ${dayName(sale.sale.until)}`, price: dollars(sale.sale.cents), per10: sale.per10 }] : []),
    ].sort((a, b) => a.per10 - b.per10);
    const january = { eggs: per10In(shop, "eggs", "2026-01"), breast: per10In(shop, "chicken-breast", "2026-01"), tub: (4999 / 1920) * 10 };
    const bottle = middleOf(shop, "rtd-shakes");
    const own = plate(portionsOf(shop), { whey: 1, "milk-low-fat": 1 });
    const eggs = foodLine(shop, "eggs")!;
    const breast = foodLine(shop, "chicken-breast")!;

    return (
      <>
        <h2>The prices side by side</h2>
        <Rows
          caption="What 10 grams of protein cost from groceries and from protein powder"
          head={["Protein from", "Price"]}
          unit="10 g of protein"
          rows={lines.map((l) => ({ name: l.name, href: l.href, note: l.note, cells: [l.price], unit: unitPrice(l.per10) }))}
          note="Groceries at the average price in US stores, powders at the list price in the maker's own shop. Bone and shell are already taken off."
        />
        <p>
          So the usual advice holds: eat first, and let powder fill the gap. A scoop with 25 grams costs {costs(25, whey)} from an ordinary tub. Four eggs have the same protein for{" "}
          {costs(25, eggs.per10)}.
        </p>

        <h2>A year ago the powder won</h2>
        <p>
          In January 2026 <Src href={COSTCO_2026}>Costco sold a tub of Optimum Nutrition with 80 servings for $49.99</Src>. That was {unitPrice(january.tub)} for 10 grams of protein. Eggs cost{" "}
          {unitPrice(january.eggs)} that month and chicken breast {unitPrice(january.breast)}.
        </p>
        <p>
          Since then whey has run short, which is <Go href="/blog/why-is-protein-powder-so-expensive">a story of its own</Go>, and eggs have come down further from their record of 2025. If either of them turns
          again, so does the answer. The figures on this page follow the prices.
        </p>

        <h2>When powder is the better buy</h2>
        <ul>
          <li>
            <b>You count calories.</b> 10 grams of protein bring about 45 calories from plain whey isolate, {Math.round(breast.kcal)} from raw chicken breast and {Math.round(eggs.kcal)} from eggs.
          </li>
          <li>
            <b>You cannot cook or cool.</b> A tub keeps for months in a cupboard and travels in a bag.
          </li>
          <li>
            <b>It replaces something more expensive.</b> Ready-made shakes cost {unitPrice(bottle)} for 10 grams of protein. A scoop of powder in a cup of milk comes to{" "}
            {unitPrice((own.cents / own.protein) * 10)}.
          </li>
          <li>
            <b>It is on sale.</b> The gap between list price and sale price is wide. <Go href="/deals">Here are the sales that run today</Go>.
          </li>
        </ul>

        <h2>What 30 grams a day cost in a month</h2>
        <Rows
          caption="Cost of 30 grams of protein a day for 30 days"
          head={["Every day", "A month"]}
          rows={[
            ...DAILY.map(({ food, amount }) => ({ ...foodLine(shop, food)!, amount })).map((l) => ({ name: l.name, href: l.href, note: l.amount, per10: l.per10 })),
            { name: "Whey powder", href: "/category/whey-protein", note: "1 heaped scoop", per10: whey },
            { name: "Protein shake", href: "/category/rtd-shakes", note: "1 bottle", per10: bottle },
          ]
            .sort((a, b) => a.per10 - b.per10)
            .map((l) => ({ name: l.name, href: l.href, note: l.note, cells: [<b key="m">{costs(900, l.per10)}</b>] }))}
        />

        <h2>Do the sum for your own tub</h2>
        <p>
          Multiply the servings by the grams of protein in each. Divide the price by that and multiply by ten. A tub for $45 with 30 servings of 25 grams: 30 × 25 = 750, and $45 ÷ 750 × 10 =
          60¢. Compare that with eggs and chicken above, or type it into <Go href="/checker">the price checker</Go>.
        </p>
      </>
    );
  },
};
