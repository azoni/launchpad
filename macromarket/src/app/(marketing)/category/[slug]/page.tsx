import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AmazonNote } from "@/components/AmazonNote";
import { JsonLd } from "@/components/JsonLd";
import { Aisles } from "@/components/photo/Aisles";
import { FoodCards } from "@/components/photo/FoodCards";
import { Photo } from "@/components/photo/Photo";
import { Levels } from "@/components/price/Levels";
import { ProductTable } from "@/components/product/ProductTable";
import { Crumbs } from "@/components/site/Crumbs";
import { Questions } from "@/components/site/Questions";
import { cardsOf } from "@/lib/catalog/cards";
import { CATEGORIES, categoryOf } from "@/lib/catalog/categories";
import { LISTS } from "@/lib/catalog/lists";
import { categoryQuestions } from "@/lib/catalog/questions";
import { perOne } from "@/lib/catalog/prices";
import { rowOf } from "@/lib/catalog/rows";
import { getShop } from "@/lib/catalog/shop";
import { perUnit, shortName, spoken } from "@/lib/catalog/words";
import { unitPrice } from "@/lib/format";
import { AISLE_PHOTO } from "@/lib/photos";
import { listJsonLd, pageMeta } from "@/lib/seo";

export const revalidate = 3600;
export const dynamicParams = false;

export const generateStaticParams = () => CATEGORIES.map(({ slug }) => ({ slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = categoryOf(slug);
  if (!c) return {};
  const shop = await getShop();
  const count = shop.items.filter((i) => i.category === c.slug).length;
  const y = shop.yardsticks[c.slug];
  return pageMeta({
    title: `${c.name}: prices per 10 g of protein`,
    description: `${c.name}: ${count} products by what their protein costs.${y ? ` A good price is ${unitPrice(y.good)} or less for 10 grams.` : ""} With labels, calories and tips.`,
    path: `/category/${c.slug}`,
    card: `category/${c.slug}`,
  });
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const c = categoryOf(slug);
  if (!c) notFound();
  const shop = await getShop();
  const items = shop.items.filter((i) => i.category === c.slug);
  const onSale = items.filter((i) => i.ad).sort((a, b) => a.ad!.per10 - b.ad!.per10);
  // fresh food: what stores advertise this week; everything else: the cheapest list prices
  const week = onSale.length >= 4;
  const cards = week ? cardsOf(onSale, 8, "week") : cardsOf(items, 8);
  const best = week ? onSale[0] : items.find((i) => i.price);
  const lead = week
    ? "The cheapest in this week's supermarket ads is "
    : best?.price?.kind === "maker"
      ? "The lowest list price belongs to "
      : best?.price?.kind === "average"
        ? "The cheapest at US average prices: "
        : "The cheapest in the last supermarket ads: ";
  const y = shop.yardsticks[c.slug];
  const lists = LISTS.filter((l) => l.category === c.slug);
  const withPrice = items.filter((i) => i.price).length;
  const rows = items.map((i) => rowOf(i, shop));

  return (
    <>
      <div className="wrap">
        <Crumbs
          trail={[
            { name: "Products", path: "/products" },
            { name: c.name, path: `/category/${c.slug}` },
          ]}
        />
        <div className="mt-2 grid grid-cols-[minmax(0,1fr)] items-start gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div>
            <h1 className="text-title">{c.name}</h1>
            <p className="prose-width mt-4 text-[1.15rem]">{c.intro}</p>
            {best && (
              <p className="prose-width mt-3">
                {lead}
                <Link href={`/food/${best.id}`} className="link font-bold">
                  {spoken(best)}
                </Link>
                {week
                  ? `, ${perUnit(perOne(best.ad!), best.ad!.food!.unit)}: ${unitPrice(best.ad!.per10)} for 10 grams of protein.`
                  : `${best.price!.kind === "maker" ? ":" : `, ${perUnit(perOne(best.price!), best.price!.food!.unit)}:`} ${unitPrice(best.price!.per10)} for 10 grams of protein.`}
              </p>
            )}
          </div>
          {cards.length < 4 && <Photo photo={AISLE_PHOTO[c.slug]} sizes="(min-width: 64rem) 24rem, 92vw" className="max-lg:aspect-5/2" first />}
        </div>
      </div>

      <div className="wrap stack mt-12">
        {cards.length >= 4 && (
          <section aria-labelledby="cheapest">
            <h2 id="cheapest" className="text-head">
              {week ? "Cheapest in this week's supermarket ads" : "Cheapest in this aisle"}
            </h2>
            <AmazonNote className="prose-width mt-2" fresh={cards.some((card) => card.wholeFoods)} />
            <FoodCards cards={cards} label={week ? "Cheapest in this week's supermarket ads" : "Cheapest protein in this aisle"} source="category" className="mt-5" />
          </section>
        )}
        {y && (
          <section aria-labelledby="pay" className="grid gap-8 lg:grid-cols-[1fr_1.6fr] lg:gap-14">
            <div>
              <h2 id="pay" className="text-head">
                What to pay
              </h2>
              <p className="mt-3">
                Every dot is one maker's list price, turned into the price of 10 grams of protein. Stores, sales and Amazon often go lower: use the limits to tell a real
                deal from a big red sticker.
              </p>
              <Link href="/checker" className="btn btn-plain mt-5">
                Check a price
              </Link>
            </div>
            <Levels shop={shop} slug={c.slug} />
          </section>
        )}

        <section aria-labelledby="all">
          <h2 id="all" className="text-head">
            All {items.length}, cheapest protein first
          </h2>
          {withPrice < items.length && (
            <p className="prose-width mt-3">
              {withPrice === 0
                ? "Nobody publishes an average price for these, so the table shows what is in them."
                : y
                  ? `Where we have no list price, the last column says at which price the whole pack is a ${y.club ? "deal" : "good buy"}.`
                  : "Products without an official average or a maker's own price stand at the end."}
            </p>
          )}
          {cards.length < 4 && rows.some((r) => r.asin || r.find) && <AmazonNote className="prose-width mt-2" />}
          <ProductTable rows={rows} caption={`${c.name}, cheapest protein first`} source="category" className="mt-5" />
        </section>

        <section aria-labelledby="tips" className="grid gap-6 lg:grid-cols-[1fr_1.6fr] lg:gap-14">
          <h2 id="tips" className="text-head">
            Before you buy
          </h2>
          <ul className="grid gap-4">
            {c.tips.map((tip) => (
              <li key={tip} className="border-t border-line pt-3">
                {tip}
              </li>
            ))}
          </ul>
        </section>

        <Questions items={categoryQuestions(shop, c.slug)} />

        <section aria-labelledby="more">
          <h2 id="more" className="text-head">
            Next aisles
          </h2>
          {lists.length > 0 && (
            <p className="mt-3">
              Best lists:{" "}
              {lists.map((l, i) => (
                <span key={l.slug}>
                  {i > 0 && ", "}
                  <Link href={`/best/${l.slug}`} className="link">
                    {l.title.toLowerCase()}
                  </Link>
                </span>
              ))}
              .
            </p>
          )}
          <Aisles shop={shop} skip={[c.slug]} className="mt-5" />
        </section>
      </div>
      <JsonLd data={listJsonLd(c.name, items.map((i) => ({ name: shortName(i), path: `/food/${i.id}` })))} />
    </>
  );
}
