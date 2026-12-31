import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BuyButton } from "@/components/BuyButton";
import { JsonLd } from "@/components/JsonLd";
import { Pack } from "@/components/pack/Pack";
import { PriceYouSee } from "@/components/price/PriceYouSee";
import { PACK_TOP } from "@/components/pack/shapes";
import { FoodHistory } from "@/components/price/FoodHistory";
import { scaleOf } from "@/components/price/Levels";
import { Strip, StripScale } from "@/components/price/Strip";
import { Verdict } from "@/components/price/Verdict";
import { Shelf } from "@/components/shelf/Shelf";
import { Crumbs } from "@/components/site/Crumbs";
import { ViewBeacon } from "@/components/ViewBeacon";
import { amazonLink } from "@/lib/amazon/asin";
import { CATEGORY } from "@/lib/catalog/categories";
import { dealPrice } from "@/lib/catalog/clubs";
import { compareSlug, pairItems, pairsWith } from "@/lib/catalog/compare";
import { placesOf } from "@/lib/catalog/lists";
import type { Priced } from "@/lib/catalog/prices";
import { fullName, kcalPer10, PRODUCTS, proteinShare } from "@/lib/catalog/products";
import { anchors, getShop, isPlainFood, type Shop } from "@/lib/catalog/shop";
import { describe, levelOf, leanness, makerLink, packSize, payAtMost, perUnit, priceNote, priceSource, shelfOf, shortName, spoken } from "@/lib/catalog/words";
import { dollars, grams, shortDay, unitPrice, whole, wholeDollars } from "@/lib/format";
import { USDA, usdaUrl } from "@/lib/market/usda";
import { FOOD_OF_PRODUCT } from "@/lib/market/foods";
import { pageMeta, productJsonLd, titleThatFits } from "@/lib/seo";

export const revalidate = 3600;
export const dynamicParams = false;

export const generateStaticParams = () => PRODUCTS.map((p) => ({ slug: p.id }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const shop = await getShop();
  const item = shop.byId.get(slug);
  if (!item) return {};
  const name = fullName(item);
  const text = describe(item, shop);
  return pageMeta({
    title: titleThatFits(`${name}: price per 10 g of protein`, `${name}: protein price`, name.length > 75 ? shortName(item) : name),
    // whole sentences only, as many as fit
    description: text.length <= 160 ? text : (text.match(/^.{60,158}?[.](?=\s)/)?.[0] ?? text.slice(0, 155)),
    path: `/food/${item.id}`,
    card: `food/${item.id}`,
    index: !item.gone,
  });
}

/** The tag beside the package, as large as it gets. */
function BigTag({ item, shop }: { item: Priced; shop: Shop }) {
  const { price } = item;
  const level = levelOf(item, shop);
  const most = price ? null : payAtMost(item, shop);
  return (
    <div className="grid grid-cols-2 overflow-hidden rounded-tag bg-white text-black">
      <div className="flex flex-col justify-between gap-4 bg-price p-3 sm:min-h-40 sm:p-4">
        <p className="leading-snug font-bold">{price ? "10 grams of protein cost" : most ? `A ${most.store ? "deal" : "good price"} for this pack` : "Protein in the pack"}</p>
        <p className="figure text-[clamp(3.3rem,1.7rem+6vw,6.5rem)]">{price ? unitPrice(price.per10) : most ? most.text : grams(item.total)}</p>
      </div>
      <div className="flex flex-col justify-center gap-2 p-3 sm:p-4">
        {price ? (
          <>
            <p className="figure text-[clamp(2.1rem,1.6rem+2vw,2.8rem)]">{unitPrice(price.cents)}</p>
            <p className="leading-snug">{priceNote(price, item)}</p>
            {level && <Verdict level={level} className="mt-1 self-start" />}
          </>
        ) : most?.store ? (
          <p className="leading-snug">or less, for {grams(item.total)} of protein. That is what the same protein costs at {most.store} on an ordinary day.</p>
        ) : most ? (
          <p className="leading-snug">or less, for {grams(item.total)} of protein. Three out of four makers ask more for as much.</p>
        ) : (
          <p className="leading-snug">Nobody publishes a usual price for this one. Type the price you see below, and you know what its protein costs.</p>
        )}
      </div>
    </div>
  );
}

export default async function FoodPage({ params }: Props) {
  const { slug } = await params;
  const shop = await getShop();
  const item = shop.byId.get(slug);
  if (!item) notFound();

  const c = CATEGORY[item.category];
  const { price, ad } = item;
  const amazon = amazonLink(item);
  const maker = makerLink(item);
  const y = shop.yardsticks[item.category];
  const plain = isPlainFood(item.id) ? FOOD_OF_PRODUCT[item.id].food : null;
  const usda = plain && USDA[plain.usdaOf?.[item.id] ?? plain.usda];
  const { breast } = anchors(shop);
  const kcal = kcalPer10(item);
  const share = proteinShare(item);
  const size = packSize(item);

  const peers = shop.items.filter((i) => i.category === item.category && i.price && i.price.kind === (price?.kind ?? "maker") && (i.price.units ?? 1) === 1);
  const cheaper = peers.filter((i) => i.id !== item.id && (!price || i.price!.per10 < price.per10));
  // a cheaper one of the same kind, or the next ones when this is the cheapest
  const others = (cheaper.length >= 3 ? cheaper : peers.filter((i) => i.id !== item.id)).slice(0, 7);
  const scale = peers.length >= 5 ? scaleOf(Math.max(...peers.map((i) => i.price!.per10), price?.per10 ?? 0)) : null;
  const pairs = pairsWith(item.id).flatMap((p) => {
    const both = pairItems(shop, p);
    return both ? [{ slug: compareSlug(p), other: both[0].id === item.id ? both[1] : both[0] }] : [];
  });
  const places = placesOf(item, shop).filter(({ place }) => place <= 25);
  const see = item.see ? shop.byId.get(item.see) : null;

  const facts: [string, string][] = [
    ["One serving", item.serving],
    ["Protein in a serving", grams(item.protein)],
    ["Calories in a serving", item.kcal == null ? "not published for this size" : String(item.kcal)],
    ["Calories with 10 g of protein", kcal == null ? "" : `${Math.round(kcal)} (${leanness(item)})`],
    ["Share of protein by weight", share ? `${Math.round(share * 100)}%` : ""],
    [plain ? `Servings in ${plain.unit}` : "Servings in the pack", String(item.servings)],
    [plain ? `Protein in ${size ?? plain.unit}` : "Protein in the pack", grams(item.total)],
    ["Fits", item.diet.map((d) => d.replace("-", " ")).join(", ")],
  ];

  return (
    <>
      <div className="wrap">
        <Crumbs
          trail={[
            { name: "Products", path: "/products" },
            { name: c.short, path: `/category/${c.slug}` },
            { name: shortName(item), path: `/food/${item.id}` },
          ]}
        />
      </div>

      <article>
        <div className="wrap grid gap-x-14 gap-y-8 pt-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:pt-6">
          <div className="lg:pt-6">
            <h1 className="text-title">{shortName(item)}</h1>
            {size && <p className="mt-2 text-[1.15rem] font-bold">{size}</p>}
            <p className="mt-4 text-[1.1rem]">{describe(item, shop)}</p>
            {see && (
              <p className="mt-3">
                Look at{" "}
                <Link href={`/food/${see.id}`} className="link font-bold">
                  {shortName(see)}
                </Link>{" "}
                instead.
              </p>
            )}
            {item.note && <p className="mt-3 border-l-8 border-price pl-4">{item.note}</p>}
            {!item.gone && (
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {amazon && (
                  <BuyButton slug={item.id} asin={item.asin} href={amazon.url} source="detail">
                    {amazon.exact ? "See today's price on Amazon" : "Search for it on Amazon"}
                  </BuyButton>
                )}
                {maker && (
                  <a href={maker.href} target="_blank" rel="noopener" className="btn btn-plain">
                    Maker's shop
                  </a>
                )}
                {item.soldAt && <p className="font-bold">Sold at {item.soldAt}. Resellers elsewhere ask much more.</p>}
              </div>
            )}
            {!item.gone && amazon && price?.kind === "maker" && dealPrice(item) && (
              <p className="mt-4">
                On Amazon it is a{" "}
                <Link href="/deals" className="link">
                  deal
                </Link>{" "}
                at <b>{wholeDollars(dealPrice(item)!)}</b> or less.
              </p>
            )}
            {item.amazon && (
              <p className="mt-4 text-[0.95rem]">
                Amazon: <b>{dollars(item.amazon.cents)}</b> as of {new Date(item.amazon.at).toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" })}{" "}
                ET. Product prices and availability are accurate as of the date/time indicated and are subject to change. Any price and availability information displayed on
                Amazon at the time of purchase will apply to the purchase of this product.
              </p>
            )}
          </div>
          <div>
            <div className="flex justify-center px-6">
              <Pack {...item.pack} top={PACK_TOP[item.pack.kind] - 3} title={`Drawing of ${shortName(item)}, not a photo`} className="w-full max-w-72" />
            </div>
            <div className="bg-black p-3 sm:p-4">
              <BigTag item={item} shop={shop} />
              {price && <p className="mt-3 text-[0.92rem] text-white first-letter:uppercase">{priceSource(price)}.</p>}
              {!plain && !item.gone && item.total > 0 && (
                <PriceYouSee slug={item.id} grams={item.total} limits={y ? { great: y.great, good: y.good, usual: y.usual } : null} breast={breast.price!.per10} />
              )}
            </div>
          </div>
        </div>

        <div className="wrap stack mt-16">
          {ad && price?.kind === "average" && (
            <section aria-labelledby="week" className="grid gap-6 lg:grid-cols-[1fr_1.7fr] lg:gap-14">
              <h2 id="week" className="text-head">
                In this week's ads
              </h2>
              <div>
                <p className="flex flex-wrap items-center gap-x-5 gap-y-3">
                  <span className="figure rounded-tag bg-price px-3 pt-3 pb-2 text-[2.6rem]">{unitPrice(ad.per10)}</span>
                  <span className="max-w-md">
                    for 10 grams of protein. {ad.ads!.now!.stores.toLocaleString("en-US")} supermarkets advertise {spoken(item)} at{" "}
                    {perUnit(ad.ads!.now!.price * 100, plain!.unit)} on average, {Math.abs(Math.round((ad.cents / price.cents - 1) * 100))}% {ad.cents < price.cents ? "below" : "above"} the usual shelf price.
                    {ad.ads!.lastYear && ` A year ago the ads said ${dollars(ad.ads!.lastYear.price * 100)}.`}
                  </span>
                </p>
                <p className="mt-3 text-[0.95rem] text-ink-soft">
                  Ads running until {shortDay(ad.date)}, collected by the USDA.{" "}
                  <Link href="/this-week" className="link">
                    See all foods on sale
                  </Link>
                </p>
              </div>
            </section>
          )}

          {plain && <FoodHistory item={item} shop={shop} />}

          <section aria-labelledby="label" className="grid gap-6 lg:grid-cols-[1fr_1.7fr] lg:gap-14">
            <div>
              <h2 id="label" className="text-head">
                What is in it
              </h2>
              <p className="mt-3 text-[0.95rem] text-ink-soft">
                {usda ? (
                  <>
                    From{" "}
                    <a href={usdaUrl(usda.id)} rel="noopener" className="link">
                      USDA FoodData Central
                    </a>
                    , raw and as sold.{usda.refuse > 0 && ` The ${usda.refuse}% that is ${item.category === "eggs-dairy" ? "shell" : "bone"} is already taken off.`}
                  </>
                ) : (
                  "From the nutrition label. Makers change recipes and pack sizes, so read the label on the one you buy."
                )}
              </p>
            </div>
            <table className="ptable">
              <caption className="sr-only">Label facts</caption>
              <tbody className="border-t-[1.5px] border-black">
                {facts
                  .filter(([, value]) => value)
                  .map(([name, value]) => (
                    <tr key={name}>
                      <th scope="row" className="w-1/2">
                        {name}
                      </th>
                      <td className="font-bold">{value}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </section>

          {scale && (
            <section aria-labelledby="place">
              <h2 id="place" className="text-head">
                {price ? "Its place on the shelf" : `What ${c.short.toLowerCase()} costs`}
              </h2>
              <p className="prose-width mt-3">
                {price
                  ? `${peers.filter((i) => i.price!.per10 < price.per10 && i.id !== item.id).length} of the other ${peers.length - 1} are cheaper per gram of protein.`
                  : `${peers.length} products in this aisle have a price. This one is not among them.`}{" "}
                {price?.kind !== "average" &&
                  `The ${whole(item.total)} grams of protein in this pack would cost ${dollars((breast.price!.per10 * item.total) / 10)} as chicken breast at the US average price.`}
              </p>
              <Strip
                max={scale.max}
                className="mt-5"
                marks={peers.map((i) => ({ cents: i.price!.per10, tip: `${shortName(i)}: ${unitPrice(i.price!.per10)}`, href: `/food/${i.id}`, on: i.id === item.id }))}
                label={`${peers.length} prices in this aisle, from ${unitPrice(peers[0].price!.per10)} to ${unitPrice(peers.at(-1)!.price!.per10)} per 10 g of protein`}
              />
              <StripScale max={scale.max} step={scale.step} format={(v) => (v === 0 ? "0" : unitPrice(v))} />
            </section>
          )}
        </div>

        {others.length >= 3 && (
          <section aria-labelledby="others" className="mt-16">
            <h2 id="others" className="wrap text-head">
              {cheaper.length >= 3 && price ? "Cheaper protein from the same aisle" : "From the same aisle"}
            </h2>
            <div className="mt-4">
              <Shelf items={shelfOf(others, 7)} label="Others from the same aisle" />
            </div>
          </section>
        )}

        <div className="wrap mt-14 grid gap-x-14 gap-y-8 sm:grid-cols-2">
          {pairs.length > 0 && (
            <section aria-labelledby="pairs">
              <h2 id="pairs" className="text-sub">
                Side by side with
              </h2>
              <ul className="mt-2">
                {pairs.slice(0, 5).map((p) => (
                  <li key={p.slug}>
                    <Link href={`/compare/${p.slug}`} className="link inline-flex min-h-11 items-center py-1.5">
                      {shortName(p.other)}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section aria-labelledby="lists">
            <h2 id="lists" className="text-sub">
              More
            </h2>
            <ul className="mt-2">
              {places.map(({ list, place }) => (
                <li key={list.slug}>
                  <Link href={`/best/${list.slug}`} className="link inline-flex min-h-11 items-center py-1.5">
                    Number {place} in {list.title.toLowerCase()}
                  </Link>
                </li>
              ))}
              <li>
                <Link href={`/category/${c.slug}`} className="link inline-flex min-h-11 items-center py-1.5">
                  Everything in {c.name.toLowerCase()}
                </Link>
              </li>
              <li>
                <Link href="/checker" className="link inline-flex min-h-11 items-center py-1.5">
                  Check the price you see in a store
                </Link>
              </li>
            </ul>
          </section>
        </div>
      </article>
      <JsonLd data={productJsonLd(item, describe(item, shop))} />
      <ViewBeacon slug={item.id} />
    </>
  );
}
