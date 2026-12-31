import Link from "next/link";
import { Photo } from "@/components/photo/Photo";
import { Crumbs } from "@/components/site/Crumbs";
import { CATEGORIES } from "@/lib/catalog/categories";
import { CHOSEN_COUNT, compareSlug, pairNames, pairItems, PAIRS, worthFinding } from "@/lib/catalog/compare";
import { getShop } from "@/lib/catalog/shop";
import { capital, shortName } from "@/lib/catalog/words";
import { unbroken, unitPrice } from "@/lib/format";
import { foodPhoto } from "@/lib/photos";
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
  // food has photos, packaged products are a list
  const tiles = first.filter(({ both }) => both.every((i) => foodPhoto(i.id)));
  const lines = first.filter((p) => !tiles.includes(p));
  return (
    <div className="wrap">
      <Crumbs trail={[{ name: "Side by side", path: "/compare" }]} />
      <h1 className="mt-2 text-title">This one or that one?</h1>
      <p className="prose-width mt-4 text-[1.15rem]">
        Two products next to each other: what 10 grams of protein cost, how many calories come with them, and what ten dollars buy.
      </p>
      <ul className="mt-8 grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
        {tiles.map(({ slug, both }) => (
          <li key={slug}>
            <Link href={`/compare/${slug}`} className="group grid grid-cols-2 gap-x-2">
              {both.map((i) => (
                <span key={i.id}>
                  <Photo photo={foodPhoto(i.id)!} sizes="(min-width: 64rem) 11.5rem, (min-width: 40rem) 23vw, 46vw" className="aspect-square" />
                  <span className="figure mt-2 block text-[1.5rem] text-green">{unitPrice(i.price!.per10)}</span>
                  <span className="mt-0.5 block leading-snug font-semibold underline-offset-3 group-hover:underline">{unbroken(shortName(i))}</span>
                </span>
              ))}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-[0.95rem] text-ink-soft">The prices are for 10 grams of protein, at the US average in stores or, where there is none, in the supermarket ads.</p>

      {lines.length > 0 && (
        <section aria-labelledby="packs" className="mt-14">
          <h2 id="packs" className="text-head">
            Powders, bars and snacks
          </h2>
          <table className="ptable mt-4 max-w-4xl">
            <caption className="sr-only">Pairs of packaged products with the price of 10 grams of protein from each</caption>
            <thead>
              <tr>
                <th scope="col">Pair</th>
                <th scope="col" className="ptable-unit w-36!">
                  10 g of protein
                </th>
              </tr>
            </thead>
            <tbody>
              {lines.map(({ slug, both }) => (
                <tr key={slug}>
                  <th scope="row">
                    <Link href={`/compare/${slug}`} className="link font-bold">
                      {capital(pairNames(both).join(" or "))}
                    </Link>
                  </th>
                  <td className="ptable-unit whitespace-nowrap">
                    {unitPrice(both[0].price!.per10)} or {unitPrice(both[1].price!.per10)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section aria-labelledby="more" className="mt-16">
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
                    <li key={slug} className="border-t border-line">
                      <Link href={`/compare/${slug}`} className="flex min-h-12 items-center py-2 leading-snug underline-offset-3 hover:text-green hover:underline">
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
