import type { Metadata } from "next";
import Link from "next/link";
import { SUBJECTS } from "@/articles";
import { thenAndNow } from "@/articles/food-prices-1942-and-now";
import { ArticleList } from "@/components/ArticleList";
import { Checker } from "@/components/price/Checker";
import { LineChart } from "@/components/price/LineChart";
import { Strip, StripScale, type StripMark } from "@/components/price/Strip";
import { Shelf } from "@/components/shelf/Shelf";
import { AisleSigns } from "@/components/shelf/AisleSigns";
import { CATEGORY } from "@/lib/catalog/categories";
import { checkData } from "@/lib/catalog/check";
import { historyOf } from "@/lib/catalog/history";
import type { Priced } from "@/lib/catalog/prices";
import { fullName } from "@/lib/catalog/products";
import { anchors, averagesOf, getShop, isPlainFood, weekOf, type Shop } from "@/lib/catalog/shop";
import type { CategorySlug } from "@/lib/catalog/types";
import { shelfOf } from "@/lib/catalog/words";
import { dayName, dayRange, dollars, monthName, unitPrice } from "@/lib/format";
import { SITE } from "@/lib/site";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: { absolute: SITE.title },
  description: SITE.description,
  alternates: { canonical: "/" },
};

/** Where the barcode ends: only a few things cost more than $3 for 10 grams of protein. */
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

export default async function HomePage() {
  const shop = await getShop();
  const { ads, bls } = shop.market;
  const { running, lines } = weekOf(shop);
  const { breast } = anchors(shop);
  const breastAd = breast.lastAd;
  // this week's ads; the last ones until the next survey is out; average prices if there is none
  const hero = lines.length
    ? {
        items: shelfOf(lines.map((l) => l.item), 7, true),
        lead: running ? "This week the cheapest comes from the supermarket ads:" : "In the last supermarket ads these foods were the cheapest:",
        label: `The cheapest protein in ${running ? "this week's" : "the last"} supermarket ads`,
        note: `Average prices in the ads of ${ads.outlets.toLocaleString("en-US")} US supermarkets, ${dayRange(ads.from, ads.to)}.${running ? "" : " New ones usually come out on Friday."} Source: USDA.`,
        href: "/this-week",
        more: running ? `All ${lines.length} foods on sale this week` : `All ${lines.length} foods from those ads`,
      }
    : {
        items: shelfOf(averagesOf(shop), 7),
        lead: "At the average prices in US stores these groceries are the cheapest:",
        label: "The cheapest protein at US average prices",
        note: `US average prices for ${monthName(bls.latest)}. Source: Bureau of Labor Statistics.`,
        href: "/price-index",
        more: "All groceries by price",
      };
  const history = historyOf(
    shop.market.bls,
    [{ id: "ground-beef", name: "Ground beef" }, { id: "chicken-breast", name: "Chicken breast" }, { id: "eggs", name: "Eggs" }, { id: "dried-beans", name: "Dried beans" }],
    { everyYears: 2 },
  );

  return (
    <>
      <section className="pt-9 sm:pt-14">
        <div className="wrap">
          <h1 className="max-w-[13ch] text-hero sm:max-w-none">
            Groceries have a unit price. <br className="hidden sm:block" />
            Protein should too.
          </h1>
          <p className="prose-width mt-5 text-[1.15rem] sm:mt-6 sm:text-[1.25rem]">
            We work out what 10 grams of protein cost, for chicken as well as for whey. {hero.lead}
          </p>
        </div>
        <div className="mt-2">
          <Shelf items={hero.items} label={hero.label} />
        </div>
        <div className="wrap mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
          <p className="text-[0.95rem] text-ink-soft">{hero.note}</p>
          <Link href={hero.href} className="btn btn-solid">
            {hero.more}
          </Link>
        </div>
      </section>

      <section className="wrap mt-20 sm:mt-28" aria-labelledby="check">
        <h2 id="check" className="text-title">
          Is it a good price?
        </h2>
        <p className="prose-width mt-3 mb-8">
          Standing in front of a tub, a box of bars or the meat counter? Type what it costs. We compare it with makers' list prices, or for groceries with the US average.
        </p>
        <Checker data={checkData(shop)} start={{ what: "whey-protein", price: "54.99", servings: "30", protein: "25" }} />
      </section>

      <section className="wrap mt-20 sm:mt-28" aria-labelledby="scale">
        <h2 id="scale" className="text-title">
          One scale for everything
        </h2>
        <p className="prose-width mt-3">
          Every line is a product, placed by the price of 10 grams of its protein. Chicken breast costs {dollars(breast.price!.cents)} a pound on average,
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

      <section className="wrap mt-20 grid gap-8 sm:mt-28 lg:grid-cols-[1fr_1.7fr] lg:gap-14" aria-labelledby="history">
        <div>
          <h2 id="history" className="text-title">
            Prices with a memory
          </h2>
          <p className="mt-4">
            The same 10 grams of protein, month by month. Within ten years eggs have been both cheaper than chicken and more expensive than beef. Beans just stay cheap.
          </p>
          <p className="mt-4">
            {breastAd
              ? breastAd.over
                ? `Stores that had boneless chicken breast in their ad until ${dayName(breastAd.date)} asked ${dollars(breastAd.cents)} a pound. `
                : `Right now stores that put boneless chicken breast in their ad ask ${dollars(breastAd.cents)} a pound. `
              : ""}
            The average shelf price is {dollars(breast.price!.cents)}.
          </p>
          <p className="mt-4">
            In 1942 a dozen eggs cost{" "}
            <Link href="/blog/food-prices-1942-and-now" className="link">
              {dollars(thenAndNow(shop).of("eggs").then)} in today&#39;s money
            </Link>
            .
          </p>
          <Link href="/price-index" className="btn btn-plain mt-6">
            Open the price index
          </Link>
        </div>
        <LineChart
          steps={history.steps}
          years={history.years}
          series={history.lines}
          label={`Price of 10 grams of protein from ground beef, chicken breast, eggs and dried beans, ${history.steps[0]} to ${history.steps.at(-1)}. All figures are on the price index page.`}
        />
      </section>

      <section className="wrap mt-20 sm:mt-28" aria-labelledby="guides">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="guides" className="text-title">
            Worth reading
          </h2>
          <Link href="/blog" className="btn btn-plain">
            All guides
          </Link>
        </div>
        <ArticleList articles={SUBJECTS.flatMap((s) => s.articles.slice(0, 2))} className="mt-6" />
      </section>

      <section className="mt-20 sm:mt-28" aria-labelledby="aisles">
        <div className="wrap">
          <h2 id="aisles" className="text-title">
            Walk the aisles
          </h2>
          <p className="prose-width mt-3">
            {shop.items.length} products, sorted by what their protein costs. The tag shows the cheapest one in each aisle.
          </p>
          <AisleSigns shop={shop} className="mt-7" />
        </div>
      </section>
    </>
  );
}
