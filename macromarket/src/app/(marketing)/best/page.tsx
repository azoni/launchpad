import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { Pack } from "@/components/pack/Pack";
import { Crumbs } from "@/components/site/Crumbs";
import { LISTS, rankList } from "@/lib/catalog/lists";
import { kcalPer10 } from "@/lib/catalog/products";
import { getShop } from "@/lib/catalog/shop";
import { shortName } from "@/lib/catalog/words";
import { unitPrice } from "@/lib/format";
import { listJsonLd, pageMeta } from "@/lib/seo";

export const revalidate = 3600;

export const metadata = pageMeta({
  title: "Best protein for the money: eight ranked lists",
  description:
    "The cheapest protein overall, the cheapest powders, bars, shakes and vegan sources, and the foods with the most protein for the fewest calories. Ranked by a rule printed on every list.",
  path: "/best",
});

export default async function BestPage() {
  const shop = await getShop();
  return (
    <div className="wrap">
      <Crumbs trail={[{ name: "Best lists", path: "/best" }]} />
      <h1 className="mt-2 text-title">Best lists, by a rule</h1>
      <p className="prose-width mt-4 text-[1.15rem]">
        No taste tests and no paid places. Every list answers one question with one rule, the same for every brand. The rule is printed above the list.
      </p>
      <ul className="mt-8 grid gap-x-12 lg:grid-cols-2">
        {LISTS.map((list) => {
          const ranked = rankList(list, shop);
          const first = ranked[0];
          return (
            <li key={list.slug} className="border-t-2 border-black">
              <Link href={`/best/${list.slug}`} className="group grid grid-cols-[5.5rem_1fr] gap-5 py-6 sm:grid-cols-[7rem_1fr]">
                <span className="self-end border-b-[10px] border-black">
                  <Pack {...first.pack} className="w-full" />
                </span>
                <span>
                  <span className="block font-tag text-sub font-[850] underline-offset-4 group-hover:underline group-hover:decoration-price group-hover:decoration-4">{list.question}</span>
                  <span className="mt-2 block leading-snug">
                    First of {ranked.length}: {shortName(first)},{" "}
                    {list.sort ? `${Math.round(kcalPer10(first)!)} calories with 10 g of protein` : `${unitPrice(first.price!.per10)} for 10 g of protein`}.
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <JsonLd data={listJsonLd("Best protein lists", LISTS.map((l) => ({ name: l.title, path: `/best/${l.slug}` })))} />
    </div>
  );
}
