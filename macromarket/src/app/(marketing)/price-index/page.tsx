import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { LineChart } from "@/components/price/LineChart";
import { Strip, StripScale, type StripMark } from "@/components/price/Strip";
import { Crumbs } from "@/components/site/Crumbs";
import { Questions } from "@/components/site/Questions";
import { BASKET, basketOf, change, per10Series, summary } from "@/lib/catalog/basket";
import { CATEGORIES, CATEGORY } from "@/lib/catalog/categories";
import { historyOf } from "@/lib/catalog/history";
import { perOne, type Priced } from "@/lib/catalog/prices";
import { fullName } from "@/lib/catalog/products";
import { anchors, getShop, isPlainFood, itemOfFood, type Shop } from "@/lib/catalog/shop";
import type { CategorySlug } from "@/lib/catalog/types";
import { quantile } from "@/lib/catalog/yardstick";
import { dollars, monthName, unitPrice } from "@/lib/format";
import { FOOD_BY_ID, FOODS } from "@/lib/market/foods";
import { pageMeta, publisher, type Question } from "@/lib/seo";
import { absolute } from "@/lib/site";

export const revalidate = 3600;

/** Where the scale ends: only a few things cost more than $3 for 10 grams of protein. */
const SCALE = 300;

const ROWS: { name: string; href: string; slug?: CategorySlug }[] = [
  { name: "Groceries", href: "/price-index" },
  ...(["whey-protein", "plant-protein", "protein-bars", "rtd-shakes", "protein-cereal-snacks", "jerky-meat-snacks"] as const).map((slug) => ({
    name: CATEGORY[slug].short,
    href: `/category/${slug}`,
    slug,
  })),
];

function rowItems(shop: Shop, slug?: CategorySlug): Priced[] {
  return shop.items.filter((i) =>
    slug ? i.category === slug && i.price?.kind === "maker" : isPlainFood(i.id) && i.price?.kind === "average" && i.price.units === 1,
  );
}

const mark = (i: Priced): StripMark => ({ cents: i.price!.per10, tip: `${fullName(i)}: ${unitPrice(i.price!.per10)}`, href: `/food/${i.id}` });

/** "4% more", "12% less", "the same" */
const moved = (p: number | null) => (p == null ? "no figure" : p === 0 ? "the same" : `${Math.abs(p)}% ${p > 0 ? "more" : "less"}`);

async function getIndex() {
  const shop = await getShop();
  const { bls } = shop.market;
  const basket = basketOf(bls);
  const foods = FOODS.flatMap((food) => {
    const series = per10Series(food, bls);
    return series ? [{ food, item: itemOfFood(shop, food), ...summary(series) }] : [];
  }).sort((a, b) => a.now.cents! - b.now.cents!);
  return { shop, bls, basket, total: summary(basket), foods };
}

export async function generateMetadata(): Promise<Metadata> {
  const { total, bls } = await getIndex();
  return pageMeta({
    title: `Protein price index, ${monthName(bls.latest)}`,
    description: `10 grams of protein from ten ordinary foods cost ${unitPrice(total.now.cents!)} in ${monthName(bls.latest)}, ${moved(change(total.now.cents, total.yearAgo.cents))} than a year before. 20 foods, monthly since 2017, free to download.`,
    path: "/price-index",
    card: "page/price-index",
  });
}

export default async function PriceIndexPage() {
  const { shop, bls, basket, total, foods } = await getIndex();
  const now = monthName(bls.latest);
  const { breast } = anchors(shop);
  const lines = historyOf(bls, [{ id: "ground-beef", name: "Ground beef" }, { id: "chicken-breast", name: "Chicken breast" }, { id: "eggs", name: "Eggs" }], { everyYears: 2 });
  const [beef, chicken, eggs] = lines.lines.map((l) => l.values);
  const known = eggs.flatMap((e, i) => (e == null || chicken[i] == null || beef[i] == null ? [] : [i]));
  const monthsKnown = known.length;
  const eggsFirst = known.filter((i) => eggs[i]! < chicken[i]! && eggs[i]! < beef[i]!).length;
  const basketLine = historyOf(bls, [{ id: "chicken-breast" }], { everyYears: 1 });
  const packaged = CATEGORIES.flatMap((c) => {
    const y = shop.yardsticks[c.slug];
    return y ? [{ c, middle: quantile(y.prices, 0.5), low: y.prices[0], count: y.prices.length }] : [];
  }).sort((a, b) => a.middle - b.middle);
  const cheapest = foods[0].food.grain ? foods.find((f) => !f.food.grain)! : foods[0];
  const jump = [...foods].sort((a, b) => (change(b.now.cents, b.yearAgo.cents) ?? -99) - (change(a.now.cents, a.yearAgo.cents) ?? -99));
  const up = jump[0];
  const down = jump.at(-1)!;

  const questions: Question[] = [
    {
      q: "What does protein cost in the US?",
      a: `${unitPrice(total.now.cents!)} for 10 grams in ${now}, as the average of ten ordinary foods from beans to ground beef. The cheapest of them, ${cheapest.food.name.toLowerCase()}, costs ${unitPrice(cheapest.now.cents!)}.`,
    },
    {
      q: "Has protein become more expensive?",
      a: `The basket costs ${moved(change(total.now.cents, total.yearAgo.cents))} than a year before and ${moved(change(total.now.cents, total.start.cents))} than in ${monthName(total.start.month)}. Its highest price was ${unitPrice(total.high.cents!)} in ${monthName(total.high.month)}.`,
    },
    {
      q: "Which protein foods rose the most?",
      a: `Within a year ${up.food.name.toLowerCase()} rose the most (${moved(change(up.now.cents, up.yearAgo.cents))} than before), ${down.food.name.toLowerCase()} fell the most (${moved(change(down.now.cents, down.yearAgo.cents))}).`,
    },
    {
      q: "May I use these figures?",
      a: "Yes, in articles, videos and classrooms, free of charge. Please name MacroMarket and link to this page. The prices themselves are published by the Bureau of Labor Statistics and are in the public domain.",
    },
  ];

  return (
    <div className="wrap">
      <Crumbs trail={[{ name: "Price index", path: "/price-index" }]} />
      <h1 className="mt-2 text-title">The protein price index</h1>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_1.7fr] lg:gap-14">
        <div>
          <p className="flex items-center gap-4">
            <span className="figure text-[clamp(3.4rem,2.8rem+2.4vw,4.4rem)] text-green">{unitPrice(total.now.cents!)}</span>
            <span className="leading-snug">
              for 10 grams of protein,
              <br />
              average of ten foods, {now}
            </span>
          </p>
          <p className="mt-5">
            That is {moved(change(total.now.cents, total.yearAgo.cents))} than a year before and {moved(change(total.now.cents, total.start.cents))} than in {monthName(total.start.month)} (
            {unitPrice(total.start.cents!)}). The most expensive month was {monthName(total.high.month)} with {unitPrice(total.high.cents!)}.
          </p>
          <p className="mt-4 text-[0.95rem] text-ink-soft">
            The basket: {BASKET.map((id) => FOOD_BY_ID[id].name.split(",")[0].toLowerCase()).join(", ")}. Each counts once. Prices are US averages from stores, collected every month by the
            Bureau of Labor Statistics.
          </p>
        </div>
        <LineChart
          steps={basketLine.steps}
          years={basketLine.years}
          series={[{ name: "Basket", values: basket.values.map((v) => (v == null ? null : Math.round(v * 10) / 10)) }]}
          label={`Average price of 10 grams of protein from ten foods, ${unitPrice(total.start.cents!)} in ${monthName(total.start.month)}, ${unitPrice(total.now.cents!)} in ${now}`}
        />
      </div>

      <div className="stack mt-16">
        <section aria-labelledby="foods">
          <h2 id="foods" className="text-head">
            Twenty foods in {now}
          </h2>
          <table className="ptable mt-5">
            <caption className="sr-only">US average prices per 10 grams of protein, cheapest first</caption>
            <thead>
              <tr>
                <th scope="col">Food</th>
                <th scope="col" className="max-sm:hidden">
                  Price
                </th>
                <th scope="col" className="max-md:hidden">
                  Against last year
                </th>
                <th scope="col" className="max-lg:hidden">
                  Against {foods[0].start.month.slice(0, 4)}
                </th>
                <th scope="col" className="max-lg:hidden">
                  Highest so far
                </th>
                <th scope="col" className="ptable-unit">
                  10 g of protein
                </th>
              </tr>
            </thead>
            <tbody>
              {foods.map((f) => (
                <tr key={f.food.id}>
                  <th scope="row">
                    <Link href={`/food/${f.item.id}`} className="link font-bold">
                      {f.food.name}
                    </Link>
                    <span className="block text-[0.9rem] text-ink-soft md:hidden">{moved(change(f.now.cents, f.yearAgo.cents))} than last year</span>
                  </th>
                  <td className="max-sm:hidden">
                    {dollars(perOne(f.item.price!))} <span className="text-ink-soft">{f.food.unit}</span>
                  </td>
                  <td className="max-md:hidden">{moved(change(f.now.cents, f.yearAgo.cents))}</td>
                  <td className="max-lg:hidden">{f.start.month === "2017-01" ? moved(change(f.now.cents, f.start.cents)) : <span className="text-ink-soft">since {f.start.month.slice(0, 4)}</span>}</td>
                  <td className="max-lg:hidden">
                    {unitPrice(f.high.cents!)} <span className="text-ink-soft">in {monthName(f.high.month)}</span>
                  </td>
                  <td className="ptable-unit">
                    <span className="figure text-[1.3rem] sm:text-[1.45rem]">{unitPrice(f.now.cents!)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="prose-width mt-3 text-[0.95rem] text-ink-soft">
            Flour, bread, pasta and rice are cheap per gram of protein, but most of what you eat with them is starch. That is why they are listed here and left out of the rankings.
          </p>
        </section>

        <section aria-labelledby="race" className="grid gap-8 lg:grid-cols-[1fr_1.7fr] lg:gap-14">
          <div>
            <h2 id="race" className="text-head">
              Beef, chicken, eggs
            </h2>
            <p className="mt-3">
              Eggs were the cheapest of the three in {eggsFirst} of {monthsKnown} months. When bird flu reached the hens they passed even ground beef, in January 2023 and again in early
              2025, and then came back down. Beef only knew one direction: from {unitPrice(foods.find((f) => f.food.id === "ground-beef")!.start.cents!)} in 2017 to{" "}
              {unitPrice(foods.find((f) => f.food.id === "ground-beef")!.now.cents!)} now.
            </p>
          </div>
          <LineChart
            steps={lines.steps}
            years={lines.years}
            series={lines.lines}
            label={`Price of 10 grams of protein from ground beef, chicken breast and eggs, ${lines.steps[0]} to ${lines.steps.at(-1)}`}
          />
        </section>

        <section aria-labelledby="packaged" className="grid gap-6 lg:grid-cols-[1fr_1.7fr] lg:gap-14">
          <div>
            <h2 id="packaged" className="text-head">
              And from a package
            </h2>
            <p className="mt-3">
              Makers' own list prices, the middle one of each aisle. We started to collect them in December 2026, so their history begins now.
            </p>
          </div>
          <table className="ptable self-start">
            <caption className="sr-only">Middle list price per 10 grams of protein by aisle</caption>
            <thead>
              <tr>
                <th scope="col">Aisle</th>
                <th scope="col">Cheapest</th>
                <th scope="col">Against the basket</th>
                <th scope="col" className="ptable-unit">
                  Middle price
                </th>
              </tr>
            </thead>
            <tbody>
              {packaged.map(({ c, middle, low, count }) => (
                <tr key={c.slug}>
                  <th scope="row">
                    <Link href={`/category/${c.slug}`} className="link font-bold">
                      {c.short}
                    </Link>
                    <span className="block text-[0.9rem] text-ink-soft">{count} prices</span>
                  </th>
                  <td>{unitPrice(low)}</td>
                  <td>{(middle / total.now.cents!).toFixed(1)} times</td>
                  <td className="ptable-unit">
                    <span className="figure text-[1.3rem] sm:text-[1.45rem]">{unitPrice(middle)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section aria-labelledby="scale">
          <h2 id="scale" className="text-head">
            One scale for everything
          </h2>
          <p className="prose-width mt-3">
            Every dot is a product, placed by the price of 10 grams of its protein. Chicken breast costs {dollars(breast.price!.cents)} a pound on average,
            which makes {unitPrice(breast.price!.per10)}. The bars start where the meat counter ends.
          </p>
          <div className="mt-8 grid gap-x-5 gap-y-1.5 sm:grid-cols-[9.5rem_1fr] sm:gap-y-3">
            {ROWS.map((row) => {
              const items = rowItems(shop, row.slug);
              const prices = items.map((i) => i.price!.per10);
              return (
                <div key={row.name} className="contents">
                  <Link href={row.href} className="link relative mt-2 self-center justify-self-start font-bold after:absolute after:-inset-x-1 after:-inset-y-3 sm:mt-0">
                    {row.name}
                  </Link>
                  <Strip
                    max={SCALE}
                    marks={items.map(mark)}
                    label={`${row.name}: ${items.length} products, from ${unitPrice(Math.min(...prices))} to ${unitPrice(Math.max(...prices))} per 10 g of protein`}
                  />
                </div>
              );
            })}
            <span className="hidden sm:block" />
            <StripScale max={SCALE} step={50} format={(c) => (c === 0 ? "0" : unitPrice(c))} />
          </div>
          <p className="mt-3 text-[0.95rem] text-ink-soft">
            Groceries: US averages for {monthName(breast.price!.date)}. Everything else: the makers' own list prices. Products above {unitPrice(SCALE)} stand at the right edge.
          </p>
        </section>

        <section aria-labelledby="data" className="grid gap-6 lg:grid-cols-[1fr_1.7fr] lg:gap-14">
          <h2 id="data" className="text-head">
            Take the data
          </h2>
          <div className="prose-width">
            <p>
              Every month since January 2017 for all twenty foods, with the price, the protein and the series number. Free to use: please name MacroMarket and link here.
            </p>
            <p className="mt-5 flex flex-wrap gap-3">
              <a href="/price-index/data.csv" className="btn btn-solid" download>
                Price index (CSV)
              </a>
              <a href="/price-index/ads.csv" className="btn btn-plain" download>
                Supermarket ads (CSV)
              </a>
            </p>
            <p className="mt-5 text-[0.95rem] text-ink-soft">
              Prices:{" "}
              <a href="https://www.bls.gov/cpi/factsheets/average-prices.htm" rel="noopener" className="link">
                Average Price Data
              </a>{" "}
              of the Bureau of Labor Statistics. Protein: USDA FoodData Central, for the food as it is bought, without bone and shell. October 2025 is missing because of the government
              shutdown.{" "}
              <Link href="/about" className="link">
                How we work it out
              </Link>
              .
            </p>
          </div>
        </section>

        <Questions items={questions} />
      </div>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Dataset",
          name: "Protein price index",
          description:
            "Monthly US average grocery prices converted to the price of 10 grams of protein for twenty foods, and the average of a ten-food basket, from January 2017 on. Prices: Bureau of Labor Statistics. Protein: USDA FoodData Central.",
          url: absolute("/price-index"),
          keywords: ["protein price", "cost per gram of protein", "grocery prices", "food prices", "United States"],
          license: "https://creativecommons.org/licenses/by/4.0/",
          isAccessibleForFree: true,
          creator: publisher,
          temporalCoverage: `2017-01/${bls.latest}`,
          spatialCoverage: "United States",
          dateModified: bls.fetchedAt,
          variableMeasured: [
            { "@type": "PropertyValue", name: "Price of 10 grams of protein", unitText: "USD" },
            { "@type": "PropertyValue", name: "Average retail price", unitText: "USD" },
          ],
          distribution: [
            { "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: absolute("/price-index/data.csv") },
            { "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: absolute("/price-index/ads.csv") },
          ],
        }}
      />
    </div>
  );
}
