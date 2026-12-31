import type { Metadata } from "next";
import Link from "next/link";
import { AmazonNote } from "@/components/AmazonNote";
import { JsonLd } from "@/components/JsonLd";
import { FoodCards } from "@/components/photo/FoodCards";
import { DealTable } from "@/components/price/DealTable";
import { Verdict } from "@/components/price/Verdict";
import { Crumbs } from "@/components/site/Crumbs";
import { Questions } from "@/components/site/Questions";
import { Sources } from "@/components/site/Sources";
import { cardsOf } from "@/lib/catalog/cards";
import { CATEGORY } from "@/lib/catalog/categories";
import { CLUBS, clubSales, dealPrice } from "@/lib/catalog/clubs";
import { dealLines, KNOWN } from "@/lib/catalog/deals";
import type { Priced } from "@/lib/catalog/prices";
import { averagesOf, getShop, weekOf } from "@/lib/catalog/shop";
import { makerLink, shortName } from "@/lib/catalog/words";
import { judge } from "@/lib/catalog/yardstick";
import { dayName, dollars, shortDay, unbroken, unitPrice, whole, wholeDollars } from "@/lib/format";
import { listJsonLd, pageMeta, type Question } from "@/lib/seo";

export const revalidate = 3600;

const title = "Protein deals: what is on sale, and the price to pay on Amazon";

export async function generateMetadata(): Promise<Metadata> {
  const [best] = clubSales();
  return pageMeta({
    title,
    description: best
      ? `Cheapest right now: ${best.brand} ${best.name} for ${dollars(best.sale.cents)} at ${best.store}. Plus the price to wait for on Amazon, product by product.`
      : "Protein powder, bars and shakes on sale, with their price per 10 grams of protein. Plus the price to wait for on Amazon, product by product.",
    path: "/deals",
    card: "page/deals",
  });
}

const PROTEIN_FITTER = {
  name: "ProteinFitter: daily price index of protein powder in US brand stores, November and December 2026",
  url: "https://proteinfitter.com/us/price-index/2026-12/",
};
const PRIME_DAY = { name: "Amazon: Prime Day 2026, June 23 to 26", url: "https://www.aboutamazon.com/news/retail/amazon-prime-day-2026-date" };
const PRIME_OCTOBER = { name: "NBC Select: Prime Big Deal Days 2026, October 6 and 7", url: "https://www.nbcnews.com/select/shopping/october-prime-day-dates-2026-rcna597737" };

export default async function DealsPage() {
  const shop = await getShop();
  const sales = clubSales();
  const makers = shop.items
    .filter((i) => i.price?.maker?.was && !i.price.maker.soldOut)
    .sort((a, b) => a.price!.per10 - b.price!.per10)
    .slice(0, 8);
  const aisles = KNOWN.map(({ kind, ids }) => ({ kind: CATEGORY[kind], lines: dealLines(shop, ids) }));
  const week = weekOf(shop);
  // this week's ads, or average prices until the next ones are out
  const groceries = week.running ? week.lines.slice(0, 7).map((a) => a.item) : averagesOf(shop).slice(0, 7);
  const optimum = shop.byId.get("optimum-nutrition-gold-standard-whey")!;
  const premier = shop.byId.get("premier-protein-shake-12pack")!;
  const quest = shop.byId.get("quest-protein-bar-cookies-cream-12pack")!;
  const upTo = (item: Priced) => wholeDollars(dealPrice(item)!);
  const bestWhey = sales.find((s) => s.category === "whey-protein");
  // the claim above the photos only stands while it is true
  const adsWin = week.running && groceries.every((g) => g.ad!.per10 < (sales[0]?.per10 ?? shop.yardsticks["whey-protein"]!.great));

  const questions: Question[] = [
    {
      q: "What is a good price for Optimum Nutrition Gold Standard on Amazon?",
      a: `${upTo(optimum)} or less for the 5 lb tub, which holds ${whole(optimum.total)} grams of protein. At that price it costs no more per gram than the club bag at Costco on an ordinary day.`,
    },
    {
      q: "What is a good price for protein shakes and bars on Amazon?",
      a: `For 12 Premier Protein shakes with 30 grams, ${upTo(premier)} or less. For a box of 12 Quest bars, ${upTo(quest)} or less.`,
    },
    {
      q: "Is Black Friday the time to buy protein powder?",
      a: "It helps a little. In 2026 the middle price of whey in US brand stores went from $22.37 a pound on November 24 to $20.98 on November 27, which is 6 percent less, and was back at $22.60 on December 30. The January sales at the clubs took more off: $19 from an $84.99 bag at Costco.",
    },
    {
      q: "Why are there no Amazon prices on this page?",
      a: "Amazon changes its prices all day long and only lets a site show them through its own data service. A price typed in here would soon be wrong. So we tell you what to pay, and Amazon tells you what it asks.",
    },
  ];

  return (
    <>
      <div className="wrap">
        <Crumbs trail={[{ name: "Deals", path: "/deals" }]} />
        <h1 className="mt-2 text-title">Protein deals</h1>
        <p className="prose-width mt-4 text-[1.15rem]">
          Amazon changes its prices all day long. Here is the price at which well-known powders, bars and shakes become a deal there.
          {bestWhey
            ? ` The best sale elsewhere right now: ${bestWhey.brand} ${bestWhey.name}, for ${dollars(bestWhey.sale.cents)} at ${bestWhey.store}, or ${unitPrice(bestWhey.per10)} for 10 grams of protein.`
            : ""}
        </p>
      </div>

      <div className="wrap stack mt-12">
        <section aria-labelledby="amazon">
          <h2 id="amazon" className="text-head">
            What to pay on Amazon
          </h2>
          <div className="prose-width mt-3 grid gap-3">
            <p>
              Open the link, check that the size is the one named here, and look at the price. At this price or below it is a deal: the protein costs no more than at Costco or Sam's
              Club on an ordinary day, and at least a tenth less than the maker itself asks.
            </p>
            <AmazonNote />
          </div>
          <div className="mt-7 grid items-start gap-x-10 gap-y-10 lg:grid-cols-2">
            {aisles.map(({ kind, lines }) => (
              <div key={kind.slug}>
                <DealTable
                  lines={lines}
                  caption={`Deal prices for ${kind.name.toLowerCase()} on Amazon`}
                  head={<h3 className="text-sub text-ink">{kind.short}</h3>}
                  source="deals"
                />
                <p className="mt-2">
                  <Link href={`/category/${kind.slug}`} className="link inline-block py-2">
                    All {kind.name.toLowerCase()}
                  </Link>
                </p>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="less">
          <h2 id="less" className="text-head">
            How to pay less on Amazon
          </h2>
          <ul className="mt-5 grid gap-x-14 gap-y-7 md:grid-cols-3">
            <li className="border-t border-line pt-3">
              <h3 className="text-sub">Tick the coupon box</h3>
              <p className="mt-2">Some products have a coupon under the price. It only counts when you tick it before you add the product to the cart.</p>
            </li>
            <li className="border-t border-line pt-3">
              <h3 className="text-sub">Subscribe, then decide</h3>
              <p className="mt-2">
                Subscribe & Save takes a few percent off, and up to 15 percent when five or more products arrive in one delivery. You can cancel after the first one ships.
              </p>
            </li>
            <li className="border-t border-line pt-3">
              <h3 className="text-sub">Read the size again</h3>
              <p className="mt-2">
                Packs shrink. Dymatize ISO 100 went from 1.6 to 1.43 lb, and Ripple's shake from 12 to 11 oz at the same $37.99 a dozen. Our price is for the size named in the table.
              </p>
            </li>
          </ul>
        </section>

        {sales.length > 0 && (
          <section aria-labelledby="clubs">
            <h2 id="clubs" className="text-head">
              On sale at Costco and Sam's Club
            </h2>
            <p className="prose-width mt-3">
              For members, in the warehouse. Online the same pack can cost a little more, and not every store has everything. Sam's Club prints only the discount, so its prices are
              the usual price minus that discount.
            </p>
            <table className="ptable mt-5">
              <caption className="sr-only">Protein on sale at Costco and Sam's Club, cheapest first</caption>
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col">Sale price</th>
                  <th scope="col" className="max-md:hidden">
                    Ends
                  </th>
                  <th scope="col" className="max-md:hidden">
                    For its kind
                  </th>
                  <th scope="col" className="ptable-unit">
                    10 g of protein
                  </th>
                </tr>
              </thead>
              <tbody>
                {sales.map((s) => {
                  const y = shop.yardsticks[s.category];
                  const name = (
                    <>
                      {s.brand} {s.name}
                    </>
                  );
                  return (
                    <tr key={`${s.store} ${s.brand} ${s.name}`}>
                      <th scope="row">
                        {s.product ? (
                          <Link href={`/food/${s.product}`} className="link font-bold">
                            {name}
                          </Link>
                        ) : (
                          <span className="font-semibold">{name}</span>
                        )}
                        <span className="block text-[0.92rem] text-ink-soft">
                          {s.store}
                          {s.sale.limit ? `, ${s.sale.limit} per member` : ""}
                          <span className="md:hidden">
                            , <span className="whitespace-nowrap">until {shortDay(s.sale.until)}</span>
                          </span>
                        </span>
                      </th>
                      <td>
                        <b>{dollars(s.sale.cents)}</b>
                        <span className="block text-[0.92rem] text-ink-soft">usually {dollars(s.usual)}</span>
                      </td>
                      <td className="whitespace-nowrap max-md:hidden">{shortDay(s.sale.until)}</td>
                      <td className="max-md:hidden">{y && <Verdict level={judge(s.per10, y)} />}</td>
                      <td className="ptable-unit">
                        <span className="figure text-[1.3rem] sm:text-[1.45rem]">{unitPrice(s.per10)}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        )}

        {makers.length > 0 && (
          <section aria-labelledby="makers">
            <h2 id="makers" className="text-head">
              Reduced in the makers' own shops
            </h2>
            <table className="ptable mt-5">
              <caption className="sr-only">Products the makers sell below their usual list price</caption>
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col">Now</th>
                  <th scope="col" className="max-sm:hidden">
                    Usual list price
                  </th>
                  <th scope="col" className="ptable-unit">
                    10 g of protein
                  </th>
                </tr>
              </thead>
              <tbody>
                {makers.map((item) => {
                  const maker = item.price!.maker!;
                  const link = makerLink(item)!;
                  return (
                    <tr key={item.id}>
                      <th scope="row">
                        <Link href={`/food/${item.id}`} className="link font-bold">
                          {unbroken(shortName(item))}
                        </Link>
                        <span className="block text-[0.92rem] text-ink-soft">
                          <a href={link.href} rel="noopener" className="underline underline-offset-2">
                            {link.host}
                          </a>
                          , checked {shortDay(maker.checked)}
                        </span>
                      </th>
                      <td className="font-bold">{dollars(maker.cents)}</td>
                      <td className="max-sm:hidden">{dollars(maker.was!)}</td>
                      <td className="ptable-unit">
                        <span className="figure text-[1.3rem] sm:text-[1.45rem]">{unitPrice(item.price!.per10)}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        )}
      </div>

      <section aria-labelledby="store" className="mt-16">
        <div className="wrap mb-6">
          <h2 id="store" className="text-head">
            {adsWin ? "Cheaper than any of these: groceries" : week.running ? "Groceries on sale this week" : "What groceries cost"}
          </h2>
          <p className="prose-width mt-3">
            {adsWin ? "The best supermarket ads of the week beat every powder, bar and shake on this page. " : ""}
            {week.running ? "All of them are on the " : "For comparison, the cheapest at US average prices. The next supermarket ads will be on the "}
            <Link href="/this-week" className="link">
              page for this week
            </Link>
            .
          </p>
        </div>
        <div className="wrap">
          <AmazonNote className="prose-width mb-6" fresh />
          <FoodCards
            cards={cardsOf(groceries, 4, week.running ? "week" : "usual")}
            label={week.running ? "The cheapest protein in this week's supermarket ads" : "The cheapest groceries at US average prices"}
            source="deals"
          />
        </div>
      </section>

      <div className="wrap stack mt-16">
        <section aria-labelledby="when">
          <h2 id="when" className="text-head">
            When protein goes on sale
          </h2>
          <dl className="mt-5 grid max-w-4xl gap-0 border-t border-line">
            {[
              ["Late December to mid-January", "The clubs' New Year sale. For 2027: at Costco from December 21 to January 18, at Sam's Club from December 30 to January 24."],
              ["June or July", "Prime Day. In 2026 it was June 23 to 26."],
              ["October", "Amazon's second Prime sale, on October 6 and 7 in 2026."],
              ["Late November", "Black Friday. Whey in brand stores was 6 percent cheaper than three days before."],
              ["Every week", "Supermarket ads, with new prices for chicken, pork, eggs, milk and beans."],
            ].map(([when, what]) => (
              <div key={when} className="grid gap-x-8 border-b border-line py-3 sm:grid-cols-[16rem_1fr]">
                <dt className="font-bold">{when}</dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
        </section>

        <Questions items={questions} />
        <Sources title="Sources" items={[...CLUBS.sources, PROTEIN_FITTER, PRIME_DAY, PRIME_OCTOBER]} />
        <p className="text-[0.95rem] text-ink-soft">Club prices as published by CostcoDrops, last checked {dayName(CLUBS.checked)}.</p>
      </div>
      <JsonLd
        data={listJsonLd(
          "Deal prices for protein on Amazon",
          aisles.flatMap((a) => a.lines.map((l) => ({ name: shortName(l.item), path: `/food/${l.item.id}` }))),
        )}
      />
    </>
  );
}
