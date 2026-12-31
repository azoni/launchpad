import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AmazonNote } from "@/components/AmazonNote";
import { BuyButton } from "@/components/BuyButton";
import { PackCredit, PackImage, Photo } from "@/components/photo/Photo";
import { Verdict } from "@/components/price/Verdict";
import { Crumbs } from "@/components/site/Crumbs";
import { Questions } from "@/components/site/Questions";
import { amazonLink } from "@/lib/amazon/asin";
import { compareSlug, pairAnswer, pairBySlug, pairCalories, pairItems, pairNames, pairQuestion, PAIRS, pairsWith, worthFinding } from "@/lib/catalog/compare";
import type { Priced } from "@/lib/catalog/prices";
import { kcalPer10, proteinShare } from "@/lib/catalog/products";
import { getShop } from "@/lib/catalog/shop";
import { capital, levelOf, packSize, priceText, shortName } from "@/lib/catalog/words";
import { dollars, grams, unitPrice } from "@/lib/format";
import { foodPhoto, packPhoto } from "@/lib/photos";
import { pageMeta, titleThatFits, type Question } from "@/lib/seo";

export const revalidate = 3600;
export const dynamicParams = false;

export const generateStaticParams = () => PAIRS.map((pair) => ({ slug: compareSlug(pair) }));

type Props = { params: Promise<{ slug: string }> };

async function find(slug: string) {
  const pair = pairBySlug(slug);
  const shop = await getShop();
  const both = pair && pairItems(shop, pair);
  return both ? { pair, both, shop } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const found = await find(slug);
  if (!found) return {};
  const { pair, both, shop } = found;
  const text = [pairAnswer(both), pairCalories(both)].filter(Boolean).join(" ");
  const names = capital(pairNames(both).join(" vs "));
  return pageMeta({
    title: titleThatFits(`${names}: which protein is cheaper?`, `${names}: protein price`, names),
    description: text.length <= 165 ? text : pairAnswer(both).slice(0, 160),
    path: `/compare/${slug}`,
    card: `compare/${slug}`,
    index: worthFinding(pair, both, shop),
  });
}

export default async function ComparePairPage({ params }: Props) {
  const { slug } = await params;
  const found = await find(slug);
  if (!found) notFound();
  const { both, shop } = found;
  const [a, b] = both;
  const [nameA, nameB] = pairNames(both);
  const photos = both.map((i) => ({ food: foodPhoto(i.id), pack: packPhoto(i.id) }));
  // two photos or none: one alone would look like the better product
  const pictured = photos.every((p) => p.food ?? p.pack);
  const priced = both.every((i) => i.price);
  const cheaper = priced ? (a.price!.per10 <= b.price!.per10 ? a : b) : null;

  const rows: { name: string; values: [string, string]; better?: 0 | 1 }[] = [];
  const add = (name: string, of: (i: Priced) => { text: string; n: number | null }, lower = true) => {
    const [x, y] = [of(a), of(b)];
    const better = x.n == null || y.n == null || Math.abs(x.n - y.n) < 1e-6 || x.text === y.text ? undefined : (x.n < y.n) === lower ? 0 : 1;
    rows.push({ name, values: [x.text, y.text], better });
  };
  if (both.some((i) => i.price)) {
    add("10 grams of protein cost", (i) => ({ text: i.price ? unitPrice(i.price.per10) : "no price", n: i.price?.per10 ?? null }));
    add("Ten dollars buy", (i) => ({ text: i.price ? `${Math.round(10000 / i.price.per10)} g of protein` : "no price", n: i.price ? 1 / i.price.per10 : null }), false);
  }
  add("Protein in a serving", (i) => ({ text: `${grams(i.protein)} (${i.serving.replace(/\s*\([^)]*\)$/, "")})`, n: null }));
  add("Calories with 10 g of protein", (i) => ({ text: kcalPer10(i) == null ? "not published" : String(Math.round(kcalPer10(i)!)), n: kcalPer10(i) }));
  add("Protein by weight", (i) => ({ text: proteinShare(i) ? `${Math.round(proteinShare(i)! * 100)}%` : "unknown", n: proteinShare(i) || null }), false);
  add("Protein in the pack", (i) => ({ text: `${grams(i.total)}${packSize(i) ? ` (${packSize(i)})` : ""}`, n: null }));
  add("Fits", (i) => ({ text: i.diet.map((d) => d.replace("-", " ")).join(", ") || "no special diet", n: null }));

  const questions: Question[] = [{ q: `Which is the cheaper protein, ${nameA} or ${nameB}?`, a: pairAnswer(both) }];
  const calories = pairCalories(both);
  if (calories) questions.push({ q: "Which one has fewer calories for its protein?", a: calories });
  if (priced) {
    questions.push({
      q: "What do 100 grams of protein cost?",
      a: `${dollars(a.price!.per10 * 10)} from ${nameA} and ${dollars(b.price!.per10 * 10)} from ${nameB}, at ${a.price!.kind === b.price!.kind && a.price!.kind === "maker" ? "the makers' list prices" : "the prices above"}.`,
    });
  }
  const more = [...pairsWith(a.id), ...pairsWith(b.id)].flatMap((p) => {
    const pairOf = pairItems(shop, p);
    return pairOf && compareSlug(p) !== slug ? [{ slug: compareSlug(p), both: pairOf }] : [];
  });

  return (
    <div className="wrap">
      <Crumbs
        trail={[
          { name: "Side by side", path: "/compare" },
          { name: `${capital(nameA)} or ${nameB}`, path: `/compare/${slug}` },
        ]}
      />
      <h1 className="mt-2 text-title">{pairQuestion(both)}</h1>
      <p className="prose-width mt-4 text-[1.15rem]">{pairAnswer(both)}</p>
      {calories && <p className="prose-width mt-3">{calories}</p>}

      <div className="mt-8 grid max-w-5xl grid-cols-2 gap-x-4 sm:gap-x-10">
        {both.map((i, n) => {
          const { food, pack } = photos[n];
          return (
            <Link key={i.id} href={`/food/${i.id}`} className="group block">
              {pictured &&
                (food ? (
                  <Photo photo={food} sizes="(min-width: 64rem) 30rem, 46vw" first />
                ) : (
                  <PackImage src={pack!} name={shortName(i)} className="aspect-4/3 w-full rounded-box bg-wash object-contain" />
                ))}
              <span className="figure mt-3 block text-[clamp(2.2rem,1.5rem+2.8vw,3.6rem)] text-green">{i.price ? unitPrice(i.price.per10) : "?"}</span>
              <span className="block text-[0.95rem] leading-tight">{i.price ? "for 10 g of protein" : "no list price"}</span>
              <span className="mt-2 block leading-snug font-semibold underline-offset-3 group-hover:underline">{shortName(i)}</span>
              {i.price && <span className="mt-0.5 block text-[0.92rem] leading-snug text-ink-soft">{priceText(i.price, i)}</span>}
              {levelOf(i, shop) && <Verdict level={levelOf(i, shop)!} className="mt-1.5" />}
            </Link>
          );
        })}
        {pictured && photos.some((p) => !p.food) && <PackCredit many className="col-span-2 mt-4" />}
      </div>

      <div className="stack mt-14">
        <section aria-labelledby="facts">
          <h2 id="facts" className="text-head">
            Line by line
          </h2>
          <table className="ptable mt-5 table-fixed">
            <caption className="sr-only">Both products, line by line</caption>
            <thead>
              <tr>
                <th scope="col" className="w-[30%]">
                  <span className="sr-only">What</span>
                </th>
                <th scope="col">{shortName(a)}</th>
                <th scope="col">{shortName(b)}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name}>
                  <th scope="row">
                    {r.name}
                  </th>
                  {r.values.map((v, n) => (
                    <td key={n} className={r.better === n ? "font-bold" : undefined}>
                      {v}
                      {r.better === n && <span className="ml-2 text-green">✓<span className="sr-only"> better</span></span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section aria-labelledby="buy" className="grid gap-8 sm:grid-cols-2 lg:gap-14">
          <h2 id="buy" className="sr-only">
            Where to buy
          </h2>
          {both.map((i) => {
            const amazon = i.gone ? null : amazonLink(i);
            return (
              <div key={i.id} className="border-t border-line pt-4">
                <h3 className="text-sub">{shortName(i)}</h3>
                <p className="mt-2">
                  {i === cheaper ? "The cheaper protein of the two. " : ""}
                  {i.gone ?? `One serving, ${i.serving}, has ${grams(i.protein)} of protein${i.kcal == null ? "" : ` and ${i.kcal} calories`}.`}
                </p>
                <p className="mt-4 flex flex-wrap gap-3">
                  <Link href={`/food/${i.id}`} className="btn btn-plain">
                    All about it
                  </Link>
                  {amazon && (
                    <BuyButton slug={i.id} asin={i.asin} href={amazon.url} source="compare">
                      {amazon.exact ? "See today's price on Amazon" : "Search for it on Amazon"}
                    </BuyButton>
                  )}
                </p>
              </div>
            );
          })}
          {both.some((i) => !i.gone && amazonLink(i)) && <AmazonNote className="sm:col-span-2" />}
        </section>

        <Questions items={questions} />

        {more.length > 0 && (
          <section aria-labelledby="more">
            <h2 id="more" className="text-head">
              Compare one of them with
            </h2>
            <ul className="mt-4 grid gap-x-12 sm:grid-cols-2">
              {more.slice(0, 8).map((m) => (
                <li key={m.slug} className="border-t border-line">
                  <Link href={`/compare/${m.slug}`} className="flex min-h-13 items-center py-2 leading-snug underline-offset-3 hover:text-green hover:underline">
                    {capital(pairNames(m.both).join(" or "))}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
