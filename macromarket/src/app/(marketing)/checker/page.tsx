import Link from "next/link";
import { Fragment } from "react";
import { Checker } from "@/components/price/Checker";
import { Verdict } from "@/components/price/Verdict";
import { Crumbs } from "@/components/site/Crumbs";
import { Questions } from "@/components/site/Questions";
import { CATEGORY } from "@/lib/catalog/categories";
import { checkData } from "@/lib/catalog/check";
import { anchors, getShop } from "@/lib/catalog/shop";
import { dollars, unitPrice, wholeDollars } from "@/lib/format";
import { pageMeta, type Question } from "@/lib/seo";

export const revalidate = 3600;

export const metadata = pageMeta({
  title: "Protein price checker: is it a good price?",
  description:
    "Type the price, the servings and the protein from the label, and see what 10 grams of protein cost and whether that is a great, good, usual or high price.",
  path: "/checker",
  card: "page/checker",
});

/** whole dollars for a pack that costs ten or more, cents below that */
const packPrice = (per10: number, grams: number) => {
  const cents = (per10 * grams) / 10;
  return cents >= 1000 ? wholeDollars(Math.floor(cents / 100) * 100) : dollars(cents);
};

export default async function CheckerPage() {
  const shop = await getShop();
  const data = checkData(shop);
  const { breast, eggs } = anchors(shop);
  const whey = data.kinds.find((k) => k.slug === "whey-protein")!;
  const bars = data.kinds.find((k) => k.slug === "protein-bars")!;
  const foods = data.foods.filter((f) => f.average && f.ad).sort((a, b) => a.ad! / a.protein - b.ad! / b.protein);

  const questions: Question[] = [
    {
      q: "How do I work out the price of protein myself?",
      a: "Multiply the servings in the pack by the protein in one serving. Divide the price by that number and multiply by 10. A $54.99 tub with 30 servings of 25 grams holds 750 grams: 54.99 / 750 × 10 = 73¢ for 10 grams.",
    },
    {
      q: "What is a good price for protein powder?",
      a: `For whey, ${unitPrice(whey.good)} or less for 10 grams of protein: three out of four of the ${whey.prices.length} list prices we track are higher. For a tub with 1,750 grams of protein (70 servings of 25 grams) that is ${packPrice(whey.good, 1750)}. At ${packPrice(whey.great, 1750)} or less it is a deal, because that is what Costco asks for the same protein on an ordinary day.`,
    },
    {
      q: "What is a good price for a protein bar?",
      a: `${unitPrice(bars.good)} or less for 10 grams of protein. A bar with 20 grams should cost ${dollars((bars.good * 20) / 10)} or less.`,
    },
    {
      q: "What should I compare it with?",
      a: `With groceries. At the US average, 10 grams of protein cost ${unitPrice(breast.price!.per10)} from boneless chicken breast and ${unitPrice(eggs.price!.per10)} from eggs. Powder, bars and shakes save time, and that is what the difference pays for.`,
    },
  ];

  return (
    <div className="wrap">
      <Crumbs trail={[{ name: "Price checker", path: "/checker" }]} />
      <h1 className="mt-2 text-title">Is it a good price?</h1>
      <p className="prose-width mt-4 mb-8 text-[1.15rem]">
        Type the price you see. The checker works out what 10 grams of protein cost and compares that with other products of the same kind, or for groceries with the US average and the
        supermarket ads.
      </p>
      <Checker data={data} start={{ what: "whey-protein" }} shareable />

      <div className="stack mt-20">
        <section aria-labelledby="limits">
          <h2 id="limits" className="text-head">
            What to pay, by aisle
          </h2>
          <p className="prose-width mt-3">
            Great means as cheap as at Costco or Sam's Club on an ordinary day; where they do not sell it, among the cheapest tenth. Good means that three out of four makers ask more in
            their own shops. The limits move when those prices move.
          </p>
          <table className="ptable mt-5">
            <caption className="sr-only">Limits for a great, good and usual price per aisle</caption>
            <thead>
              <tr>
                <th scope="col">10 g of protein for up to</th>
                {(["great", "good", "usual"] as const).map((level) => (
                  <th key={level} scope="col">
                    <Verdict level={level} short />
                  </th>
                ))}
                <th scope="col" className="max-md:hidden">
                  A typical pack
                </th>
              </tr>
            </thead>
            <tbody>
              {data.kinds.map((k) => {
                const total = k.pack.servings * k.pack.protein;
                const pack = `${k.pack.servings} ${CATEGORY[k.slug as keyof typeof CATEGORY].pack.word.split(" ")[0]} of ${k.pack.protein}\u00a0g`;
                const at = (
                  <>
                    great at <b>{packPrice(k.great, total)}</b>, good at <b>{packPrice(k.good, total)}</b>
                  </>
                );
                return (
                  <Fragment key={k.slug}>
                    <tr className="max-md:border-b-0">
                      <th scope="row" className="max-md:pb-1">
                        <Link href={`/category/${k.slug}`} className="link font-bold">
                          {k.name}
                        </Link>
                        <span className="block text-[0.9rem] text-ink-soft">{k.prices.length} list prices</span>
                      </th>
                      <td className="max-md:pb-1">{unitPrice(k.great)}</td>
                      <td className="font-bold max-md:pb-1">{unitPrice(k.good)}</td>
                      <td className="max-md:pb-1">{unitPrice(k.usual)}</td>
                      <td className="max-md:hidden">
                        {at}
                        <span className="block text-[0.9rem] text-ink-soft">{pack}</span>
                      </td>
                    </tr>
                    {/* a phone has no room for the last column: it becomes a line of its own */}
                    <tr className="md:hidden">
                      <td colSpan={4} className="pt-0! pl-0! text-[0.95rem]">
                        {pack}: {at}
                      </td>
                    </tr>
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </section>

        <section aria-labelledby="groceries">
          <h2 id="groceries" className="text-head">
            What to pay for groceries
          </h2>
          <p className="prose-width mt-3">
            The usual price is the US average in stores, the ad price what stores ask on average when the food is in their weekly ad. Around the ad price: buy more than you need
            today.
          </p>
          <table className="ptable mt-5">
            <caption className="sr-only">Usual price and ad price of groceries</caption>
            <thead>
              <tr>
                <th scope="col">Food</th>
                <th scope="col">Usual price</th>
                <th scope="col">Ad price</th>
                <th scope="col" className="ptable-unit">
                  10 g of protein in the ad
                </th>
              </tr>
            </thead>
            <tbody>
              {foods.map((f) => (
                <tr key={f.id}>
                  <th scope="row">
                    <Link href={f.href} className="link font-bold">
                      {f.name}
                    </Link>
                    <span className="block text-[0.9rem] text-ink-soft">{f.unit}</span>
                  </th>
                  <td>{dollars(f.average!)}</td>
                  <td className="font-bold">{dollars(f.ad!)}</td>
                  <td className="ptable-unit">
                    <span className="figure text-[1.6rem]">{unitPrice((f.ad! / f.protein) * 10)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <Questions items={questions} />
      </div>
    </div>
  );
}
