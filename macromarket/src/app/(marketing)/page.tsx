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
import { cardsOf } from "@/lib/catalog/cards";
import { checkData } from "@/lib/catalog/check";
import { BEST_KNOWN, dealLines, FRESH_KNOWN, KNOWN } from "@/lib/catalog/deals";
import { historyOf } from "@/lib/catalog/history";
import { anchors, getShop, weekOf } from "@/lib/catalog/shop";
import { dayName, dollars } from "@/lib/format";
import { GUIDE_PHOTO } from "@/lib/photos";
import { SITE } from "@/lib/site";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: { absolute: SITE.title },
  description:
    "What to pay for protein powder, bars and shakes on Amazon, and what 10 grams of protein cost in chicken, eggs, beans and hundreds of other foods. Updated every week.",
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const shop = await getShop();
  const { running, lines } = weekOf(shop);
  const { breast } = anchors(shop);
  const breastAd = breast.lastAd;
  const priced = cardsOf(
    FRESH_KNOWN.map((id) => shop.byId.get(id)!),
    FRESH_KNOWN.length,
    "now",
  );
  // only the ads have a price for some of them: without ads one row is full, two are not
  const fresh = priced.slice(0, priced.length < FRESH_KNOWN.length ? 4 : undefined).sort((a, b) => a.cents - b.cents);
  const history = historyOf(
    shop.market.bls,
    [{ id: "ground-beef", name: "Ground beef" }, { id: "chicken-breast", name: "Chicken breast" }, { id: "eggs", name: "Eggs" }, { id: "dried-beans", name: "Dried beans" }],
    { everyYears: 2 },
  );

  const deals = dealLines(shop, BEST_KNOWN);
  const dealCount = KNOWN.reduce((sum, { ids }) => sum + dealLines(shop, ids).length, 0);

  const old = articleBySlug("food-prices-1942-and-now")!;
  const guides = SUBJECTS.flatMap((s) => s.articles.filter((a) => a !== old).slice(0, 2)).slice(0, 5);

  return (
    <>
      <section className="wrap pt-8 sm:pt-12">
        <DealCards lines={deals} source="home" label="Protein on Amazon, and the price to pay">
          <h1 className="text-hero">What to pay for protein on Amazon</h1>
          <p className="mt-4 max-w-xl text-[1.12rem] sm:text-[1.2rem]">
            We work out what 10 grams of protein cost in {shop.items.length} foods, powders and bars, and at which price a pack is a deal. The buttons show you what Amazon asks today.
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
        </DealCards>
        <div className="mt-8 flex flex-wrap items-start gap-x-6 gap-y-4">
          <Link href="/deals" className="btn btn-plain">
            All {dealCount} deal prices
          </Link>
          <div className="grid max-w-2xl flex-1 basis-80 gap-1.5">
            <p>
              At this price or below, the protein costs no more than at Costco or Sam's Club on an ordinary day. Amazon changes its prices all day long, so look before you buy.
            </p>
            <AmazonNote />
            <PackCredit many />
          </div>
        </div>
      </section>

      <section className="wrap mt-16 sm:mt-24" aria-labelledby="fresh">
        <h2 id="fresh" className="text-title">
          Fresh food, from Amazon or Whole Foods
        </h2>
        <p className="prose-width mt-3">
          Both deliver chicken, eggs and milk in many towns. The prices here are from ordinary stores, so you can tell whether delivery is worth it.
        </p>
        <AmazonNote className="prose-width mt-2" fresh />
        <FoodCards cards={fresh} label="Fresh food and what stores charge for it" source="home" className="mt-7" />
        <Link href={lines.length ? "/this-week" : "/price-index"} className="btn btn-plain mt-6">
          {running ? `All ${lines.length} foods on sale this week` : lines.length ? `All ${lines.length} foods from the last supermarket ads` : "All groceries by price"}
        </Link>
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
