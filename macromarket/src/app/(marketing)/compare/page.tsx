import Link from "next/link";
import { Pack } from "@/components/pack/Pack";
import { PACK_TOP } from "@/components/pack/shapes";
import { Crumbs } from "@/components/site/Crumbs";
import { CATEGORIES } from "@/lib/catalog/categories";
import { CHOSEN_COUNT, compareSlug, pairNames, pairItems, PAIRS, worthFinding } from "@/lib/catalog/compare";
import { getShop } from "@/lib/catalog/shop";
import { capital, shortName } from "@/lib/catalog/words";
import { unitPrice } from "@/lib/format";
import { pageMeta } from "@/lib/seo";

export const revalidate = 3600;

export const metadata = pageMeta({
  title: "Side by side: which protein is cheaper?",
  description:
    "Chicken or eggs, concentrate or isolate, Quest or David: two products next to each other, with the price of 10 grams of protein, calories and what the same money buys.",
  path: "/compare",
  card: "page/compare",
});

export default async function ComparePage() {
  const shop = await getShop();
  const all = PAIRS.flatMap((pair) => {
    const both = pairItems(shop, pair);
    return both && worthFinding(pair, both, shop) ? [{ slug: compareSlug(pair), both }] : [];
  });
  // the pairs people ask for, if both have a price to show
  const first = all.filter(({ both }, i) => i < CHOSEN_COUNT && both.every((p) => p.price));
  const rest = all.filter((p) => !first.includes(p));
  return (
    <div className="wrap">
      <Crumbs trail={[{ name: "Side by side", path: "/compare" }]} />
      <h1 className="mt-2 text-title">This one or that one?</h1>
      <p className="prose-width mt-4 text-[1.15rem]">
        Two products next to each other: what 10 grams of protein cost, how many calories come with them, and what ten dollars buy.
      </p>
      <ul className="mt-8 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {first.map(({ slug, both }) => {
          const top = Math.max(0, Math.min(...both.map((i) => PACK_TOP[i.pack.kind])) - 6);
          return (
            <li key={slug}>
              <Link href={`/compare/${slug}`} className="group block">
                <span className="flex items-end justify-around px-4">
                  {both.map((i) => (
                    <Pack key={i.id} {...i.pack} top={top} className="w-[40%]" />
                  ))}
                </span>
                <span className="grid grid-cols-2 gap-2 bg-black p-2">
                  {both.map((i) => (
                    <span key={i.id} className="rounded-tag bg-white p-2 leading-tight">
                      <span className="figure -m-2 mb-2 block rounded-t-tag bg-price px-2 pt-2.5 pb-1.5 text-[1.7rem]">{unitPrice(i.price!.per10)}</span>
                      <span className="text-[0.88rem] font-bold">{shortName(i)}</span>
                    </span>
                  ))}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <section aria-labelledby="more" className="mt-20">
        <h2 id="more" className="text-head">
          More pairs, by aisle
        </h2>
        <div className="mt-6 grid gap-x-12 gap-y-10 lg:grid-cols-2">
          {CATEGORIES.map((c) => {
            const here = rest.filter(({ both }) => both[0].category === c.slug);
            return here.length ? (
              <section key={c.slug} aria-labelledby={c.slug}>
                <h3 id={c.slug} className="text-sub">
                  {c.short}
                </h3>
                <ul className="mt-2">
                  {here.map(({ slug, both }) => (
                    <li key={slug} className="border-t-[1.5px] border-black">
                      <Link href={`/compare/${slug}`} className="flex min-h-12 items-center py-2 leading-snug underline-offset-4 hover:underline hover:decoration-price hover:decoration-4">
                        {capital(pairNames(both).join(" or "))}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null;
          })}
        </div>
      </section>
    </div>
  );
}
