import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AmazonNote } from "@/components/AmazonNote";
import { JsonLd } from "@/components/JsonLd";
import { Photo } from "@/components/photo/Photo";
import { ProductTable } from "@/components/product/ProductTable";
import { Crumbs } from "@/components/site/Crumbs";
import { Questions } from "@/components/site/Questions";
import { listBySlug, LISTS, rankList, type BestList } from "@/lib/catalog/lists";
import { perOne, type Priced } from "@/lib/catalog/prices";
import { kcalPer10 } from "@/lib/catalog/products";
import { rowOf } from "@/lib/catalog/rows";
import { anchors, getShop, isPlainFood, type Shop } from "@/lib/catalog/shop";
import { capital, perUnit, said, shortName } from "@/lib/catalog/words";
import { dollars, unitPrice } from "@/lib/format";
import { LIST_PHOTO } from "@/lib/photos";
import { listJsonLd, pageMeta, type Question } from "@/lib/seo";

export const revalidate = 3600;
export const dynamicParams = false;

/** Long enough to be useful, short enough to read. The rest is on the products page. */
const LONGEST = 50;

export const generateStaticParams = () => LISTS.map(({ slug }) => ({ slug }));

type Props = { params: Promise<{ slug: string }> };

/** "Eggs at 31¢ (31 grams for a dollar)" or for the lean lists the calories */
const score = (list: BestList, i: Priced) => (list.sort ? `${Math.round(kcalPer10(i)!)} calories` : unitPrice(i.price!.per10));

const priceOf = (i: Priced) => (i.price!.food ? perUnit(perOne(i.price!), i.price!.food.unit) : `${dollars(i.price!.cents)} at the maker's list price`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const list = listBySlug(slug);
  if (!list) return {};
  const ranked = rankList(list, await getShop());
  const [a, b] = ranked;
  const text = `${capital(said(a))} (${score(list, a)}) before ${said(b)} (${score(list, b)}). ${ranked.length} products ranked by one printed rule, with labels and current prices.`;
  return pageMeta({
    title: list.question,
    description: text.length <= 165 ? text : `${ranked.length} products ranked by one printed rule: ${list.title.toLowerCase()}, with labels, calories and current prices.`,
    path: `/best/${list.slug}`,
    card: `best/${list.slug}`,
  });
}

function questionsFor(list: BestList, ranked: Priced[], shop: Shop): Question[] {
  const [a, b, c] = ranked;
  const { breast, eggs } = anchors(shop);
  if (list.sort) {
    return [
      { q: list.question, a: `${shortName(a)}, ${shortName(b)} and ${shortName(c)}: ${score(list, a)}, ${score(list, b)} and ${score(list, c)} come with 10 grams of protein. Pure protein has 40.` },
      { q: "How is it worked out?", a: "Calories in a serving divided by the grams of protein in it, times ten. Both figures are on every nutrition label." },
    ];
  }
  const brand = ranked.find((i) => i.price!.kind === "maker");
  return [
    {
      q: list.question,
      a: `${capital(said(a))}: ${unitPrice(a.price!.per10)} for 10 grams of protein (${priceOf(a)}). Then ${said(b)} at ${unitPrice(b.price!.per10)} and ${said(c)} at ${unitPrice(c.price!.per10)}.`,
    },
    {
      q: "How much protein does a dollar buy?",
      a: `${Math.round(1000 / a.price!.per10)} grams from ${said(a)}. For comparison: ${Math.round(1000 / eggs.price!.per10)} grams from eggs and ${Math.round(1000 / breast.price!.per10)} from boneless chicken breast at the US average price.`,
    },
    ...(brand
      ? [
          {
            q: "Why do some brands not appear?",
            a: "We rank by prices we can show the source for: the US average for groceries and the maker's own web shop for packaged products. A brand that sells only through stores and Amazon has no list price, so it is not ranked. The price checker still tells you whether its price is a good one.",
          },
        ]
      : []),
  ];
}

export default async function BestListPage({ params }: Props) {
  const { slug } = await params;
  const list = listBySlug(slug);
  if (!list) notFound();
  const shop = await getShop();
  const ranked = rankList(list, shop);
  const shown = ranked.slice(0, LONGEST);
  const [a, b, c] = ranked;
  const groceries = shown.some((i) => isPlainFood(i.id));

  return (
    <>
      <div className="wrap">
        <Crumbs
          trail={[
            { name: "Best lists", path: "/best" },
            { name: list.title, path: `/best/${list.slug}` },
          ]}
        />
        <div className="mt-2 grid grid-cols-[minmax(0,1fr)] items-start gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div>
            <h1 className="text-title">{list.question}</h1>
            <p className="prose-width mt-4 text-[1.15rem]">
              {list.sort
                ? `${shortName(a)}: only ${score(list, a)} come with 10 grams of protein. ${shortName(b)} and ${shortName(c)} follow with ${score(list, b)} and ${score(list, c)}.`
                : `${capital(said(a))}: ${unitPrice(a.price!.per10)} for 10 grams of protein, ${priceOf(a)}. Next come ${said(b)} at ${unitPrice(b.price!.per10)} and ${said(c)} at ${unitPrice(c.price!.per10)}.`}
            </p>
            <p className="prose-width mt-3">{list.intro(shop)}</p>
          </div>
          <Photo photo={LIST_PHOTO[slug]} sizes="(min-width: 64rem) 24rem, 92vw" className="max-lg:aspect-5/2" first />
        </div>
      </div>

      <div className="wrap stack mt-12">
        <section aria-labelledby="list">
          <h2 id="list" className="text-head">
            {list.title}
          </h2>
          <p className="prose-width mt-3">
            <b>The rule:</b> {list.rule}
          </p>
          <AmazonNote className="prose-width mt-2" />
          <ProductTable rows={shown.map((i) => rowOf(i, shop))} caption={list.title} source="collection" numbered className="mt-5" />
          {ranked.length > shown.length && (
            <p className="mt-4">
              {ranked.length - shown.length} more follow.{" "}
              <Link href="/products" className="link">
                See all products
              </Link>
              .
            </p>
          )}
          <p className="prose-width mt-4 text-[0.95rem] text-ink-soft">
            {groceries && "Groceries carry the US average price in stores. "}
            Packaged products carry the list price in the maker's own shop; stores and Amazon may sell them for less.{" "}
            <Link href="/about" className="link">
              How we work it out
            </Link>
            .
          </p>
        </section>

        <Questions items={questionsFor(list, ranked, shop)} />

        <section aria-labelledby="others">
          <h2 id="others" className="text-head">
            Other questions, other lists
          </h2>
          <ul className="mt-4 grid gap-x-12 sm:grid-cols-2">
            {LISTS.filter((l) => l.slug !== list.slug).map((l) => (
              <li key={l.slug} className="border-t border-line">
                <Link href={`/best/${l.slug}`} className="flex min-h-13 items-center font-semibold underline-offset-3 hover:text-green hover:underline">
                  {l.question}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <JsonLd data={listJsonLd(list.title, shown.map((i) => ({ name: shortName(i), path: `/food/${i.id}` })))} />
    </>
  );
}
