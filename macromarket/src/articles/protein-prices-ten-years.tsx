import { LineChart } from "@/components/price/LineChart";
import { basketOf, change, summary } from "@/lib/catalog/basket";
import { historyOf, type History } from "@/lib/catalog/history";
import type { Shop } from "@/lib/catalog/shop";
import { dollars, monthName, unitPrice, wholeDollars } from "@/lib/format";
import { proteinIn } from "@/lib/market/foods";
import { DATA_SOURCES } from "@/lib/sources";
import { thenAndNow } from "./food-prices-1942-and-now";
import { Go, Rows, Src } from "./parts";
import type { Article } from "./types";

const EGGS = { name: "American Farm Bureau Federation: falling egg prices, May 13, 2026", url: "https://www.fb.org/market-intel/declining-egg-prices-squeeze-farmers" };
const LEVELS = { name: "Bureau of Labor Statistics: what average prices can and cannot show", url: "https://www.bls.gov/cpi/factsheets/average-prices.htm" };
const SHUTDOWN = {
  name: "Bureau of Labor Statistics: effects of the 2025 government shutdown",
  url: "https://www.bls.gov/cpi/additional-resources/2025-federal-government-shutdown-impact-cpi.htm",
};

const TABLE = ["ground-beef", "chuck-roast", "sirloin-steak", "bacon", "ham-boneless", "pork-chops", "whole-chicken", "chicken-breast", "chicken-legs", "eggs", "milk-whole", "cheddar", "dried-beans"];

type Line = History["lines"][number];

const inYear = (history: History, line: Line, year: string) =>
  history.months.flatMap((m, i) => (m.startsWith(year) && line.values[i] != null ? [line.values[i]!] : []));

/** The average of a calendar year, in cents for 10 g of protein. */
function yearly(history: History, line: Line, year: string): number {
  const values = inYear(history, line, year);
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/** The newest year with a price for every food: early in a year one of them may have none yet. */
function newestYear(history: History): string {
  const years = [...new Set(history.months.map((m) => m.slice(0, 4)))];
  return years.findLast((year) => history.lines.every((line) => inYear(history, line, year).length > 0))!;
}

/** The month with the highest or lowest price of one food. */
function peak(history: History, line: Line, sign: 1 | -1) {
  let at = -1;
  line.values.forEach((v, i) => {
    if (v != null && (at < 0 || v * sign > line.values[at]! * sign)) at = i;
  });
  return { month: history.steps[at], price: dollars((line.values[at]! * proteinIn(line.food)) / 10) };
}

const known = (shop: Shop) => {
  const history = historyOf(shop.market.bls, TABLE.map((id) => ({ id })));
  const last = newestYear(history);
  const rows = history.lines
    .map((line) => {
      const then = yearly(history, line, "2017");
      const now = yearly(history, line, last);
      return { line, then, now, percent: change(now, then)! };
    })
    .sort((a, b) => b.percent - a.percent);
  return { last, rows, of: (id: string) => rows.find((r) => r.line.food.id === id)! };
};

const more = (percent: number) => (percent >= 0 ? `${percent}% more` : `${-percent}% less`);

export const article: Article = {
  slug: "protein-prices-ten-years",
  title: "How protein prices changed in ten years: eggs, chicken, beef and beans",
  description:
    "What 10 grams of protein have cost in US stores since 2017, food by food: beef up year after year, eggs up and down again, beans and chicken much calmer.",
  lead: (shop) => {
    const s = summary(basketOf(shop.market.bls));
    const { of } = known(shop);
    return `Protein from ten everyday foods costs ${unitPrice(s.now.cents!)} for 10 grams, ${more(change(s.now.cents, s.start.cents)!)} than in ${monthName(s.start.month)}. Behind that average are three different stories. Ground beef costs ${more(of("ground-beef").percent)} than in 2017 and has risen every year. Eggs shot up twice and came back. Chicken breast jumped once, in 2022, and has stayed there.`;
  },
  published: "2026-12-30",
  updated: "2026-12-30",
  packs: [{ kind: "eggs", color: "sky", label: "Eggs" }, { kind: "mince", color: "red", label: "Beef" }, { kind: "beans", color: "green", label: "Beans" }],
  more: ["food-prices-1942-and-now", "protein-when-beef-is-expensive", "most-protein-for-a-dollar", "why-is-protein-powder-so-expensive"],
  sources: [DATA_SOURCES.averages, LEVELS, SHUTDOWN, EGGS, DATA_SOURCES.nutrients],
  Body: ({ shop }) => {
    const { bls } = shop.market;
    const { last, rows, of } = known(shop);
    const three = historyOf(bls, [{ id: "ground-beef", name: "Ground beef" }, { id: "chicken-breast", name: "Chicken breast" }, { id: "eggs", name: "Eggs" }]);
    const [beef, breast, eggs] = three.lines;
    const months = three.months.map((_, i) => [beef, breast, eggs].map((l) => l.values[i])).filter((v): v is number[] => v.every((p) => p != null));
    const eggsFirst = months.filter(([b, c, e]) => e < b && e < c).length;
    const top = peak(three, eggs, 1);
    const bottom = peak(three, eggs, -1);
    const dozen = dollars(bls.series[eggs.food.series!].prices.findLast((p) => p != null)! * 100);
    return (
      <>
        <h2>Three foods, three stories</h2>
        <LineChart
          className="article-wide pt-1"
          steps={three.steps}
          years={three.years}
          series={three.lines}
          label={`Price of 10 grams of protein from ground beef, chicken breast and eggs, ${three.steps[0]} to ${three.steps.at(-1)}`}
        />
        <p className="text-[0.95rem] text-ink-soft">
          Price of 10 grams of protein at the average price in US stores. The Bureau of Labor Statistics collects these prices every month; October 2025 is missing because of{" "}
          <Src href={SHUTDOWN.url}>the government shutdown</Src>.
        </p>

        <h3>Eggs: up, down, up, down</h3>
        <p>
          The cheapest dozen was {bottom.price} in {bottom.month}, the most expensive {top.price} in {top.month}. Bird flu was behind it. When it reaches a farm the whole flock is culled, and new hens
          need months before they lay. Early in 2026 it cost <Src href={EGGS.url}>nearly 21 million birds</Src>, but by then more hens were laying and people were buying fewer eggs. Now
          a dozen costs {dozen}. For comparison, <Go href="/blog/food-prices-1942-and-now">in 1942 it was about {wholeDollars(Math.round(thenAndNow(shop).of("eggs").then / 100) * 100)} in today&#39;s money</Go>.
        </p>

        <h3>Beef: one direction</h3>
        <p>
          Ground beef has become more expensive every single year since 2018. The national herd has been shrinking since 2019, and <Go href="/blog/protein-when-beef-is-expensive">it will take years to grow
          back</Go>.
        </p>

        <h3>Chicken: one jump</h3>
        <p>
          Protein from chicken breast cost {unitPrice(yearly(three, breast, "2021"))} on average in 2021 and {unitPrice(yearly(three, breast, "2022"))} in 2022. In {last} it is{" "}
          {unitPrice(yearly(three, breast, last))}. While everything around it moved, chicken stayed put for years.
        </p>

        <h2>Food by food</h2>
        <Rows
          caption={`Price of 10 grams of protein in 2017 and ${last}, by food`}
          head={["10 g of protein from", "2017", "Change"]}
          unit={last}
          rows={rows.map((r) => ({
            name: r.line.name,
            cells: [unitPrice(r.then), `${r.percent > 0 ? "+" : ""}${r.percent}%`],
            unit: unitPrice(r.now),
          }))}
          note={`Averages of all months of a year${bls.latest.startsWith(last) ? `; for ${last} up to ${monthName(bls.latest)}` : ""}.`}
        />
        <p>
          The order hardly changed. Beans were the cheapest protein in 2017 and still are. Sirloin was among the most expensive and still is. What moved is the distance between them:{" "}
          {unitPrice(of("ground-beef").then)} against {unitPrice(of("chicken-breast").then)} for beef and chicken breast then, {unitPrice(of("ground-beef").now)} against{" "}
          {unitPrice(of("chicken-breast").now)} now.
        </p>

        <h2>What to take from it</h2>
        <ul>
          <li>
            <b>Eggs are the best bet in most months.</b> In {eggsFirst} of {months.length} months their protein cost less than that of chicken breast and ground beef. When the headlines say eggs are
            expensive, switch to chicken and come back later.
          </li>
          <li>
            <b>Chicken is the steady one.</b> If you plan meals for a year, plan with it, and buy more when it is <Go href="/this-week">in the ads</Go>.
          </li>
          <li>
            <b>Beans protect you from all of this.</b> They went from {unitPrice(of("dried-beans").then)} to {unitPrice(of("dried-beans").now)}.
          </li>
        </ul>

        <h2>Before you quote these figures</h2>
        <p>
          The Bureau itself <Src href={LEVELS.url}>warns</Src> that average prices show what people paid, and not a pure change in price: package sizes and brands shift over the years. For groceries as
          plain as eggs or ground beef that matters little. We convert them to protein with the USDA's figures for each food, after bone and shell. The monthly numbers, with a file to download, are on{" "}
          <Go href="/price-index">the price index page</Go>. You may use them if you name MacroMarket.
        </p>
      </>
    );
  },
};
