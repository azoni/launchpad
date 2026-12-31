import type { Metadata } from "next";
import Link from "next/link";
import { AmazonNote } from "@/components/AmazonNote";
import { JsonLd } from "@/components/JsonLd";
import { OrderLinks } from "@/components/OrderLinks";
import { FoodCards } from "@/components/photo/FoodCards";
import { Crumbs } from "@/components/site/Crumbs";
import { Questions } from "@/components/site/Questions";
import { cardsOf } from "@/lib/catalog/cards";
import { amazonLink } from "@/lib/catalog/order";
import { perOne, type Priced } from "@/lib/catalog/prices";
import { averagesOf, getShop, weekOf } from "@/lib/catalog/shop";
import { capital, perUnit, spoken } from "@/lib/catalog/words";
import { dayName, dayRange, dollars, monthName, shortDay, unitPrice } from "@/lib/format";
import type { Food } from "@/lib/market/foods";
import { listJsonLd, pageMeta, type Question } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const revalidate = 3600;

interface Line {
  food: Food;
  item: Priced;
  /** in dollars, for one unit */
  now: number;
  /** the US average in stores, for one unit */
  usual: number | null;
  stores: number;
  /** in percent against last week's ads, last year's ads and the usual shelf price */
  week: number | null;
  year: number | null;
  shelf: number | null;
}

const percent = (now: number, then: number | null | undefined) => (then ? Math.round((now / then - 1) * 100) : null);

async function getWeek() {
  const shop = await getShop();
  const week = weekOf(shop);
  const lines: Line[] = week.lines.flatMap(({ food, item }) => {
    const ads = item.ad!.ads!;
    if (!ads.now) return [];
    const usual = item.price?.kind === "average" ? perOne(item.price) / 100 : null;
    return [
      {
        food,
        item,
        now: ads.now.price,
        usual,
        stores: ads.now.stores,
        week: percent(ads.now.price, ads.lastWeek?.price),
        year: percent(ads.now.price, ads.lastYear?.price),
        shelf: percent(ads.now.price, usual),
      },
    ];
  });
  return { shop, lines, ads: shop.market.ads, running: week.running };
}

export async function generateMetadata(): Promise<Metadata> {
  const { lines, ads, running } = await getWeek();
  const [a, b, c] = lines;
  if (!c) {
    return pageMeta({
      title: "The cheapest protein this week",
      description: "What supermarkets advertise this week, turned into the price of 10 grams of protein. Every Friday, from the USDA's survey of the weekly ads.",
      path: "/this-week",
      card: "page/this-week",
    });
  }
  return pageMeta({
    title: `Cheapest protein ${running ? "this week" : "in the last ads"}: supermarket ads, ${dayRange(ads.from, ads.to)}`,
    description: `${capital(spoken(a.item))} ${unitPrice(a.item.ad!.per10)}, ${spoken(b.item)} ${unitPrice(b.item.ad!.per10)}, ${spoken(c.item)} ${unitPrice(c.item.ad!.per10)} for 10 g of protein. ${lines.length} foods from the ads of ${ads.outlets.toLocaleString("en-US")} US stores.`,
    path: "/this-week",
    card: "page/this-week",
  });
}

/** "5% less", "the same", "12% more" */
const against = (p: number | null) => (p == null ? "not on sale" : p === 0 ? "the same" : `${Math.abs(p)}% ${p < 0 ? "less" : "more"}`);

function Change({ value, className }: { value: number | null; className?: string }) {
  return <span className={cn(value == null && "text-ink-soft", value != null && value <= -5 && "font-bold text-green", value != null && value >= 5 && "font-bold text-high", className)}>{against(value)}</span>;
}

const inWords = (l: Line) => `${spoken(l.item)} (${perUnit(l.now * 100, l.food.unit)})`;
const list = (parts: string[]) => (parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`);

/** No survey for weeks: say so, and show what groceries cost on average. */
async function NoAds() {
  const shop = await getShop();
  const items = averagesOf(shop);
  return (
    <>
      <div className="wrap">
        <Crumbs trail={[{ name: "This week", path: "/this-week" }]} />
        <h1 className="mt-2 text-title">No new supermarket ads yet</h1>
        <p className="prose-width mt-4 text-[1.15rem]">
          This page lives on a survey the US Department of Agriculture publishes on Fridays. The last one we have ended on {dayName(shop.market.ads.to)}. Until the next one is out, these groceries
          are the cheapest at the average prices of {monthName(shop.market.bls.latest)}.
        </p>
      </div>
      <div className="wrap mt-8">
        <AmazonNote className="prose-width mb-6" fresh />
        <FoodCards cards={cardsOf(items, 8)} label="The cheapest groceries at US average prices" source="week" />
      </div>
      <p className="wrap mt-8">
        <Link href="/price-index" className="btn btn-solid">
          All groceries by price
        </Link>
      </p>
    </>
  );
}

export default async function ThisWeekPage() {
  const { lines, ads, running } = await getWeek();
  const [first, second, third] = lines;
  if (!third) return <NoAds />;
  const falls = lines.filter((l) => l.week != null && l.week <= -5).sort((a, b) => a.week! - b.week!).slice(0, 4);
  const rises = lines.filter((l) => l.week != null && l.week >= 5).sort((a, b) => b.week! - a.week!).slice(0, 4);
  const bargains = lines.filter((l) => l.shelf != null && l.shelf <= -20).sort((a, b) => a.shelf! - b.shelf!).slice(0, 5);
  const oneDollar = lines.slice(0, 3).map((l) => `${Math.round(1000 / l.item.ad!.per10)} grams from ${spoken(l.item, false)}`);

  const questions: Question[] = [
    {
      q: `What is the cheapest protein ${running ? "this week" : "in the last supermarket ads"}?`,
      a: `${capital(spoken(first.item))}, at ${perUnit(first.now * 100, first.food.unit)} in the ads: ${unitPrice(first.item.ad!.per10)} for 10 grams of protein. ${capital(spoken(second.item))} and ${spoken(third.item)} follow with ${unitPrice(second.item.ad!.per10)} and ${unitPrice(third.item.ad!.per10)}.`,
    },
    {
      q: `How much protein ${running ? "does a dollar buy this week" : "did a dollar buy in those ads"}?`,
      a: `About ${list(oneDollar)}, at the average advertised price.`,
    },
    {
      q: "When do new prices come out?",
      a: `Usually on Friday, before a holiday sometimes a day or two earlier. The ads in the newest survey end by ${dayName(ads.to)}.`,
    },
    {
      q: "Why does my store ask more?",
      a: "These are averages of the stores that have the food in their weekly ad. A store without that ad sells it at its normal shelf price, which is often a quarter to a half higher.",
    },
    {
      q: "Where do the prices come from?",
      a: `The US Department of Agriculture reads the weekly ads of supermarket chains, ${ads.outlets.toLocaleString("en-US")} stores in the newest survey, and publishes the average prices. We divide them by the protein in the edible part: bone and shell are taken off.`,
    },
  ];

  return (
    <>
      <div className="wrap">
        <Crumbs trail={[{ name: "This week", path: "/this-week" }]} />
        <h1 className="mt-2 text-title">{running ? "The cheapest protein this week" : "The cheapest protein in the last ads"}</h1>
        {!running && (
          <p className="mt-4 max-w-2xl rounded-box bg-wash px-4 py-3">
            These ads ended on {dayName(ads.to)}. The next survey usually comes out on Friday, and then this page changes by itself.
          </p>
        )}
        <p className="prose-width mt-4 text-[1.15rem]">
          {capital(spoken(first.item))}: {perUnit(first.now * 100, first.food.unit)} in the supermarket ads, which makes {unitPrice(first.item.ad!.per10)} for 10 grams of protein. Next
          come {spoken(second.item)} at {unitPrice(second.item.ad!.per10)} and {spoken(third.item)} at {unitPrice(third.item.ad!.per10)}.
        </p>
        <p className="mt-2 text-[0.95rem] text-ink-soft">
          {running ? "Ads running" : "Ads from"} {dayRange(ads.from, ads.to)}, in {ads.outlets.toLocaleString("en-US")} US supermarkets. Source: USDA.
        </p>
      </div>

      <div className="wrap stack mt-8">
        <div>
          <AmazonNote className="prose-width mb-6" fresh />
          <FoodCards cards={cardsOf(lines.map((l) => l.item), 8, "week")} label={`The cheapest foods in ${running ? "this week's" : "the last"} ads`} source="week" />
        </div>

        <section aria-labelledby="all">
          <h2 id="all" className="text-head">
            All {lines.length} foods {running ? "on sale" : "in those ads"}
          </h2>
          <table className="ptable mt-5">
            <caption className="sr-only">Average advertised prices, cheapest protein first</caption>
            <thead>
              <tr>
                <th scope="col">Food</th>
                <th scope="col" className="max-md:hidden">
                  Price in the ads
                </th>
                <th scope="col" className="max-lg:hidden">
                  Against {running ? "last week" : "the week before"}
                </th>
                <th scope="col" className="max-lg:hidden">
                  Against last year
                </th>
                <th scope="col" className="max-md:hidden">
                  Against the shelf price
                </th>
                <th scope="col" className="ptable-unit">
                  10 g of protein
                </th>
                <th scope="col" className="pl-7 max-lg:hidden">
                  Order it
                </th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => {
                const order = amazonLink(l.item);
                return (
                  <tr key={l.food.id}>
                    <th scope="row">
                      <Link href={`/food/${l.item.id}`} className="group block">
                        <span className="font-semibold underline-offset-3 group-hover:text-green group-hover:underline">{l.food.name}</span>
                        <span className="block text-[0.9rem] text-ink-soft md:hidden">
                          {perUnit(l.now * 100, l.food.unit)}
                          {l.shelf != null && `, ${against(l.shelf)} than usual`}
                        </span>
                        <span className="block text-[0.9rem] text-ink-soft max-md:hidden">in {l.stores.toLocaleString("en-US")} stores</span>
                      </Link>
                      {order && <OrderLinks id={l.item.id} name={l.food.name} amazon={order.url} wholeFoods={order.wholeFoods} source="week" className="-mb-1.5 lg:hidden" />}
                    </th>
                    <td className="max-md:hidden">
                      <b>{dollars(l.now * 100)}</b>
                      <span className="block text-[0.85rem] text-ink-soft">{l.food.unit}</span>
                    </td>
                    <td className="max-lg:hidden">
                      <Change value={l.week} />
                    </td>
                    <td className="max-lg:hidden">
                      <Change value={l.year} />
                    </td>
                    <td className="max-md:hidden">{l.shelf == null ? <span className="text-ink-soft">no average</span> : <Change value={l.shelf} />}</td>
                    <td className="ptable-unit">
                      <span className="figure text-[1.3rem] sm:text-[1.45rem]">{unitPrice(l.item.ad!.per10)}</span>
                    </td>
                    <td className="w-56 pl-7 max-lg:hidden">
                      {order && <OrderLinks id={l.item.id} name={l.food.name} amazon={order.url} wholeFoods={order.wholeFoods} source="week" />}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        <section aria-labelledby="moves" className="grid gap-x-14 gap-y-10 lg:grid-cols-3">
          <h2 id="moves" className="sr-only">
            What changed
          </h2>
          <div>
            <h3 className="text-sub">Far below the shelf price</h3>
            {bargains.length ? (
              <ul className="mt-3 grid gap-2">
                {bargains.map((l) => (
                  <li key={l.food.id} className="border-t border-line pt-2">
                    <b>{capital(spoken(l.item, false))}</b>: {dollars(l.now * 100)} instead of {perUnit(l.usual! * 100, l.food.unit)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3">Nothing is much cheaper than usual.</p>
            )}
          </div>
          <div>
            <h3 className="text-sub">Cheaper than {running ? "last week" : "the week before"}</h3>
            {falls.length ? (
              <ul className="mt-3 grid gap-2">
                {falls.map((l) => (
                  <li key={l.food.id} className="border-t border-line pt-2">
                    <b>{capital(spoken(l.item, false))}</b>: {perUnit(l.now * 100, l.food.unit)}, {against(l.week)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3">No price fell by 5% or more.</p>
            )}
          </div>
          <div>
            <h3 className="text-sub">Dearer than {running ? "last week" : "the week before"}</h3>
            {rises.length ? (
              <ul className="mt-3 grid gap-2">
                {rises.map((l) => (
                  <li key={l.food.id} className="border-t border-line pt-2">
                    <b>{capital(spoken(l.item, false))}</b>: {perUnit(l.now * 100, l.food.unit)}, {against(l.week)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3">No price rose by 5% or more.</p>
            )}
          </div>
        </section>

        <section aria-labelledby="freezer" className="grid gap-6 lg:grid-cols-[1fr_1.6fr] lg:gap-14">
          <h2 id="freezer" className="text-head">
            Buy it when it is in the ad
          </h2>
          <div className="prose-width">
            <p>
              {bargains.length > 1
                ? `${running ? "This week the gap is" : "In these ads the gap was"} largest for ${list(bargains.slice(0, 3).map(inWords))}. `
                : ""}
              Raw chicken, pork and beef keep their quality in the freezer{" "}
              <a href="https://www.foodsafety.gov/food-safety-charts/cold-food-storage-charts" rel="noopener" className="link">
                for months
              </a>
              , so the ad week is the time to buy for the next ones.
            </p>
            <p className="mt-3">
              Standing in the store already?{" "}
              <Link href="/checker" className="link">
                The price checker
              </Link>{" "}
              compares the tag in front of you with the US average and with these ads. For the long view see{" "}
              <Link href="/price-index" className="link">
                ten years of prices
              </Link>
              .
            </p>
          </div>
        </section>

        <Questions items={questions} />
      </div>
      <JsonLd data={listJsonLd(`Cheapest protein in US supermarket ads until ${shortDay(ads.to)}`, lines.map((l) => ({ name: l.food.name, path: `/food/${l.item.id}` })))} />
    </>
  );
}
