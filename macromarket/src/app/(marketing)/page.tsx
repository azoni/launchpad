import type { Metadata } from "next";
import Link from "next/link";
import { articleBySlug, articlePath, SUBJECTS } from "@/articles";
import { thenAndNow } from "@/articles/food-prices-1942-and-now";
import { AmazonNote } from "@/components/AmazonNote";
import { PhotoLine } from "@/components/ArticleList";
import { Aisles } from "@/components/photo/Aisles";
import { FoodCards } from "@/components/photo/FoodCards";
import { PackCredit, Photo } from "@/components/photo/Photo";
import { Checker } from "@/components/price/Checker";
import { DealCards } from "@/components/price/DealCards";
import { LineChart } from "@/components/price/LineChart";
import { checkData } from "@/lib/catalog/check";
import { clubSales } from "@/lib/catalog/clubs";
import { BEST_KNOWN, dealLines, KNOWN } from "@/lib/catalog/deals";
import { historyOf } from "@/lib/catalog/history";
import { anchors, averagesOf, getShop, weekOf } from "@/lib/catalog/shop";
import { cardsOf } from "@/lib/catalog/words";
import { dayName, dayRange, dollars, monthName, shortDay, unitPrice } from "@/lib/format";
import { GUIDE_PHOTO } from "@/lib/photos";
import { SITE } from "@/lib/site";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: { absolute: SITE.title },
  description: SITE.description,
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const shop = await getShop();
  const { ads, bls } = shop.market;
  const { running, lines } = weekOf(shop);
  const { breast } = anchors(shop);
  const breastAd = breast.lastAd;
  // this week's ads; the last ones until the next survey is out; average prices if there is none
  const hero = lines.length
    ? {
        title: running ? "What protein costs this week" : "What protein costs",
        cards: cardsOf(lines.map((l) => l.item), 6, true),
        label: `The cheapest protein in ${running ? "this week's" : "the last"} supermarket ads`,
        note: `The cheapest in the ads of ${ads.outlets.toLocaleString("en-US")} US supermarkets, ${dayRange(ads.from, ads.to)}, average prices from the USDA.${running ? "" : " New ones usually come out on Friday."}`,
        href: "/this-week",
        more: running ? `All ${lines.length} foods on sale this week` : `All ${lines.length} foods from those ads`,
      }
    : {
        title: "What protein costs",
        cards: cardsOf(averagesOf(shop), 6),
        label: "The cheapest protein at US average prices",
        note: `The cheapest at US average prices for ${monthName(bls.latest)}, from the Bureau of Labor Statistics.`,
        href: "/price-index",
        more: "All groceries by price",
      };
  const history = historyOf(
    shop.market.bls,
    [{ id: "ground-beef", name: "Ground beef" }, { id: "chicken-breast", name: "Chicken breast" }, { id: "eggs", name: "Eggs" }, { id: "dried-beans", name: "Dried beans" }],
    { everyYears: 2 },
  );

  const deals = dealLines(shop, BEST_KNOWN);
  const dealCount = KNOWN.reduce((sum, { ids }) => sum + dealLines(shop, ids).length, 0);
  const [sale] = clubSales();

  const old = articleBySlug("food-prices-1942-and-now")!;
  const guides = SUBJECTS.flatMap((s) => s.articles.filter((a) => a !== old).slice(0, 2)).slice(0, 5);

  return (
    <>
      <section className="wrap pt-8 sm:pt-12">
        <FoodCards cards={hero.cards} label={hero.label}>
          <h1 className="text-hero">{hero.title}</h1>
          <p className="mt-4 max-w-xl text-[1.12rem] sm:text-[1.2rem]">
            We work out the price of 10 grams of protein for {shop.items.length} foods, powders and bars, so you can compare a chicken with a tub of whey.
          </p>
          <form action="/products" role="search" className="mt-6 flex max-w-xl gap-2.5">
            <label htmlFor="q" className="sr-only">
              Search foods, powders and bars
            </label>
            <input id="q" name="q" type="search" placeholder="Search foods and brands" autoComplete="off" enterKeyHint="search" className="field min-w-0 flex-1" />
            <button type="submit" className="btn btn-solid">
              Search
            </button>
          </form>
        </FoodCards>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href={hero.href} className="btn btn-plain">
            {hero.more}
          </Link>
          <p className="max-w-2xl flex-1 basis-80 text-[0.95rem] text-ink-soft">{hero.note}</p>
        </div>
      </section>

      <section className="wrap mt-16 sm:mt-24" aria-labelledby="amazon">
        <h2 id="amazon" className="text-title">
          What to pay on Amazon
        </h2>
        <p className="prose-width mt-3">
          Amazon changes its prices all day long. At this price or below it is a deal: the protein then costs no more than at Costco or Sam's Club on an ordinary day. Open the
          link and see where the price stands today.
        </p>
        <AmazonNote className="prose-width mt-2" />
        <DealCards lines={deals} source="home" className="mt-7" />
        <PackCredit many className="mt-5" />
        <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-4">
          <Link href="/deals" className="btn btn-plain">
            All {dealCount} deal prices
          </Link>
          {sale && (
            <p>
              On sale until {shortDay(sale.sale.until)}: {sale.brand} {sale.name}, {dollars(sale.sale.cents)} at {sale.store}, or {unitPrice(sale.per10)} for 10 grams.
            </p>
          )}
        </div>
      </section>

      <section className="wrap mt-16 sm:mt-24" aria-labelledby="aisles">
        <h2 id="aisles" className="text-title">
          By aisle
        </h2>
        <Aisles shop={shop} className="mt-6" />
      </section>

      <section className="wrap mt-16 sm:mt-24" aria-labelledby="check">
        <h2 id="check" className="text-title">
          Is it a good price?
        </h2>
        <p className="prose-width mt-3 mb-8">
          Standing in front of a tub, a box of bars or the meat counter? Type what it costs. We compare it with makers' list prices, or for groceries with the US average.
        </p>
        <Checker data={checkData(shop)} start={{ what: "whey-protein", price: "54.99", servings: "30", protein: "25" }} />
      </section>

      <section className="wrap mt-16 grid gap-8 sm:mt-24 lg:grid-cols-[1fr_1.7fr] lg:gap-14" aria-labelledby="history">
        <div>
          <h2 id="history" className="text-title">
            Ten years of prices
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

      <section className="wrap mt-16 sm:mt-24" aria-labelledby="guides">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="guides" className="text-title">
            Guides
          </h2>
          <Link href="/blog" className="link inline-flex min-h-11 items-center">
            All guides
          </Link>
        </div>
        <div className="mt-6 grid gap-x-12 gap-y-9 lg:grid-cols-2">
          <Link href={articlePath(old)} className="group block">
            <Photo photo={GUIDE_PHOTO[old.slug]} sizes="(min-width: 64rem) 34rem, 92vw" />
            <span className="mt-3 block text-[1.35rem] leading-snug font-bold tracking-[-0.015em] underline-offset-3 group-hover:underline">{old.title}</span>
            <span className="mt-1.5 block text-ink-soft">{old.description}</span>
            <span className="mt-1.5 block text-[0.85rem] text-ink-soft">Bath, Maine, December 1940. Photo: Jack Delano, Library of Congress.</span>
          </Link>
          <ul className="grid content-start gap-6">
            {guides.map((a) => (
              <li key={a.slug}>
                <PhotoLine href={articlePath(a)} photo={GUIDE_PHOTO[a.slug]} title={a.title} text={a.description} />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
