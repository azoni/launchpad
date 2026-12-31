import { weekOf } from "@/lib/catalog/shop";
import { shortName } from "@/lib/catalog/words";
import type { CategorySlug } from "@/lib/catalog/types";
import { dayName, dollars, grams, monthName, unitPrice } from "@/lib/format";
import { DATA_SOURCES } from "@/lib/sources";
import { type FoodLine, foodLine, foodLines, listed, listOf, perDollar, toOrder } from "./figures";
import { Go, Rows } from "./parts";
import type { Article } from "./types";

const LINE = 35;

const PACKAGED: CategorySlug[] = ["plant-protein", "whey-protein", "protein-bars", "rtd-shakes", "protein-cereal-snacks", "jerky-meat-snacks"];

const table = (lines: FoodLine[]) =>
  lines.map((l) => ({ name: l.name, href: l.href, note: l.price, cells: [<b key="g">{grams(perDollar(l.per10))}</b>], unit: unitPrice(l.per10) }));

export const article: Article = {
  slug: "most-protein-for-a-dollar",
  title: "Which foods give you the most protein for a dollar?",
  description:
    "Grams of protein for a dollar from beans, chicken, eggs, milk, beef and powder, at US average prices and in the newest supermarket ads. Updated by itself.",
  lead: (shop) => {
    const normal = foodLines(shop, { average: true });
    const over = normal.filter((l) => perDollar(l.per10) >= LINE);
    const week = foodLines(shop, { week: true }).filter((l) => perDollar(l.per10) >= LINE);
    const [first] = normal;
    const { running } = weekOf(shop);
    const ads = week.length
      ? ` In ${running ? "this week's" : "the last"} supermarket ads ${week.length} foods ${running ? "do" : "did"}, led by ${week[0].said} with ${perDollar(week[0].per10)} grams.`
      : "";
    return `${first.name}: a dollar buys about ${perDollar(first.per10)} grams. At ordinary prices ${
      over.length > 1 ? `only ${listOf(over.map((l) => l.said))} give you ${LINE} grams or more` : `nothing else reaches ${LINE} grams`
    }.${ads}`;
  },
  published: "2026-12-30",
  updated: "2026-12-30",
  more: ["100-grams-of-protein-a-day", "protein-when-beef-is-expensive", "is-protein-powder-cheaper-than-eggs-or-chicken", "protein-prices-ten-years"],
  order: {
    title: "Cheap protein that comes in the mail",
    rule: "The lowest list prices of everything packaged that we track, one product of each brand.",
    pick: (shop) => toOrder(shop, 6, () => true),
  },
  sources: Object.values(DATA_SOURCES),
  Body: ({ shop }) => {
    const { bls, ads } = shop.market;
    const { running, lines } = weekOf(shop);
    const until = lines.map((a) => a.item.ad!.date).sort().at(-1);
    const flour = foodLine(shop, "flour")!;
    const pasta = foodLine(shop, "pasta")!;
    const breast = foodLine(shop, "chicken-breast")!;
    return (
      <>
        <h2>At ordinary prices</h2>
        <p>
          The average price in US stores in {monthName(bls.latest)}, as the Bureau of Labor Statistics collects it. Bone and shell hold no protein you can eat, so they are taken off first.
        </p>
        <Rows caption="Grams of protein for a dollar at US average prices" head={["Food", "For a dollar"]} unit="10 g of protein" rows={table(foodLines(shop, { average: true }))} />

        {until && (
          <>
            <h2>{running ? "In this week's ads" : "In the last ads"}</h2>
            <p>
              What supermarkets {running ? "advertise" : "advertised"} until {dayName(until)}, from {ads.outlets.toLocaleString("en-US")} stores in the USDA's weekly survey. This list looks
              different every week, and it is where the cheap protein is.
            </p>
            <Rows
              caption={`Grams of protein for a dollar in ${running ? "this week's" : "the last"} supermarket ads`}
              head={["Food", "For a dollar"]}
              unit="10 g of protein"
              rows={table(foodLines(shop, { week: true }).slice(0, 12))}
            />
            <p>
              All of them, with last week's and last year's price, are on <Go href="/this-week">the page for this week</Go>.
            </p>
          </>
        )}

        <h2>From a box, a tub or a bottle</h2>
        <p>The cheapest product of each kind, at the list price in the maker's own shop.</p>
        <Rows
          caption="Grams of protein for a dollar from packaged protein"
          head={["Product", "For a dollar"]}
          unit="10 g of protein"
          rows={PACKAGED.flatMap((c) => listed(shop, (i) => i.category === c)[0] ?? [])
            .sort((a, b) => a.price!.per10 - b.price!.per10)
            .map((i) => ({
              name: shortName(i),
              href: `/food/${i.id}`,
              note: dollars(i.price!.cents),
              cells: [<b key="g">{grams(perDollar(i.price!.per10))}</b>],
              unit: unitPrice(i.price!.per10),
            }))}
        />

        <h2>Flour would win, and it does not help</h2>
        <p>
          All-purpose flour gives you {perDollar(flour.per10)} grams for a dollar and pasta {perDollar(pasta.per10)}. But 10 grams of protein from flour bring {Math.round(flour.kcal)} calories
          with them, from pasta {Math.round(pasta.kcal)}, from chicken breast {Math.round(breast.kcal)}. 100 grams of protein from flour alone would be about{" "}
          {(Math.round(flour.kcal / 10) * 100).toLocaleString("en-US")} calories. That is why we leave grains out of the lists.
        </p>

        <h2>What the dollar does not tell you</h2>
        <ul>
          <li>
            <b>Calories.</b> Beans bring {Math.round(foodLine(shop, "dried-beans")!.kcal)} calories with 10 grams of protein, eggs {Math.round(foodLine(shop, "eggs")!.kcal)}. If you eat for
            muscle on a budget that is welcome, if you want to lose weight it is not. <Go href="/best/high-protein-low-calorie">The leanest foods</Go> have their own list.
          </li>
          <li>
            <b>Work.</b> Dried beans need soaking and an hour or more on the stove, leg quarters a knife and an oven.
          </li>
          <li>
            <b>Your store.</b> These are averages for the whole country. If you pay more, <Go href="/checker">the checker</Go> tells you how much more than usual.
          </li>
        </ul>
      </>
    );
  },
};
