import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { Pack } from "@/components/pack/Pack";
import { PACK_TOP } from "@/components/pack/shapes";
import { Calculator } from "@/components/price/Calculator";
import { Crumbs } from "@/components/site/Crumbs";
import { Questions } from "@/components/site/Questions";
import { Sources } from "@/components/site/Sources";
import { DAY_PACKS, dayData } from "@/lib/catalog/day";
import { getShop } from "@/lib/catalog/shop";
import { dollars, monthName, unitPrice } from "@/lib/format";
import { GOALS, gramsFor, NUTRITION_SOURCES as S } from "@/lib/nutrition";
import { pageMeta, type Question } from "@/lib/seo";
import { absolute, SITE } from "@/lib/site";

export const revalidate = 3600;

const title = "Protein calculator: how much you need and what it costs";
const description =
  "Type your weight, get your grams of protein a day from the official guidelines, and see what they cost from eggs, chicken, beans, milk, whey, bars or shakes.";

export const metadata = pageMeta({ title, description, path: "/calculator", card: "page/calculator" });

export default async function CalculatorPage() {
  const shop = await getShop();
  const data = dayData(shop);
  const per100 = (id: string) => {
    const p = data.portions.find((x) => x.id === id)!;
    return dollars((p.cents / p.protein) * 100);
  };
  const per10 = (id: string) => {
    const p = data.portions.find((x) => x.id === id)!;
    return unitPrice((p.cents / p.protein) * 10);
  };
  const [adult, train] = GOALS;
  const at150 = { adult: gramsFor(150, adult), train: gramsFor(150, train), minimum: gramsFor(150, GOALS.at(-1)!) };

  const questions: Question[] = [
    {
      q: "How much protein do I need a day?",
      a: `The official minimum for a healthy adult is 0.8 grams for each kilogram of body weight, which is ${at150.minimum.low} grams at 150 pounds. The US Dietary Guidelines for 2025 to 2030 name a higher goal of 1.2 to 1.6 grams: ${at150.adult.low} to ${at150.adult.high} grams at 150 pounds. For people who train, sports nutrition experts advise 1.4 to 2 grams.`,
    },
    {
      q: "What does 100 grams of protein a day cost?",
      a: `${per100("dried-beans")} from dried beans, ${per100("eggs")} from eggs, ${per100("chicken-breast")} from boneless chicken breast and ${per100("ground-beef")} from ground beef, at the US average prices of ${monthName(data.month)}. At the middle of the makers' list prices it is ${per100("whey")} from whey powder and ${per100("shake")} from ready-made shakes.`,
    },
    {
      q: "Do I need a gram of protein for every pound I weigh?",
      a: "No. Across 49 trials with strength training, the gain from more protein levelled off at about 1.6 grams per kilogram, or 0.73 grams per pound. The scientists could not rule out a benefit up to 2.2 grams per kilogram, which is where the gram per pound comes from. It is the cautious upper end, not the point where the benefit was found.",
    },
    {
      q: "Can I eat too much protein?",
      a: "There is no official upper limit. In 28 trials with healthy adults, eating 1.5 grams per kilogram or more did not harm the kidneys; the longest ran two years. With kidney disease the advice is different: about 0.8 grams per kilogram and not more than 1.3, agreed with a doctor.",
    },
    {
      q: "Do I have to spread it over the day?",
      a: "The total for the day counts most. The body takes in far more than 30 grams from one meal. If you want to spread it, sports scientists suggest about 0.4 grams per kilogram in each of four meals, which is 27 grams at 150 pounds.",
    },
    {
      q: "Do I need protein powder?",
      a: `No. Food does the job, and most Americans already eat more than the official minimum. Powder saves cooking, and at today's list prices you pay for that: 10 grams of protein cost ${per10("whey")} from whey powder and ${per10("eggs")} from eggs.`,
    },
  ];

  const packs = Object.fromEntries(
    data.portions.map((p) => {
      const pack = DAY_PACKS[p.id];
      return [p.id, <Pack key={p.id} {...pack} top={Math.max(0, PACK_TOP[pack.kind] - 6)} className="max-h-13 w-full" />];
    }),
  );

  return (
    <div className="wrap">
      <Crumbs trail={[{ name: "Protein calculator", path: "/calculator" }]} />
      <h1 className="mt-2 text-title">How much protein do you need, and what does it cost?</h1>
      <p className="prose-width mt-4 mb-8 text-[1.15rem]">
        Type your weight and pick what fits you. You get the range from the guidelines, and what it costs a day at the US average prices of {monthName(data.month)}.
      </p>

      <Calculator data={data} packs={packs} />

      <div className="stack mt-16">
        <section aria-labelledby="ask" className="border-l-8 border-black pl-5">
          <h2 id="ask" className="text-sub">
            Ask a doctor or dietitian first
          </h2>
          <p className="prose-width mt-2">
            This calculator is for healthy adults. If you have kidney disease, diabetes or another long-term illness, are pregnant or nursing, or take a medicine for weight loss, the
            right amount can be lower or higher. With{" "}
            <a href={S.kidneyDiet.url} rel="noopener" className="link">
              kidney disease
            </a>{" "}
            too much protein can do harm, and so can too little.
          </p>
        </section>

        <section aria-labelledby="prices">
          <h2 id="prices" className="text-head">
            How the prices are worked out
          </h2>
          <div className="prose-width mt-3 grid gap-3">
            <p>
              Groceries count at the US average in stores, collected every month by the Bureau of Labor Statistics. Yogurt and cottage cheese have no official average, so they count at
              the average price in the supermarket ads. "Ordinary groceries" is our <Link href="/price-index" className="link">protein basket</Link>: ten foods from chicken legs
              to dried beans, each giving a tenth of the protein.
            </p>
            <p>
              Powder, bars and shakes count at the middle of the makers' own list prices: half of the products cost less, half cost more. The cheap ones are in our{" "}
              <Link href="/best" className="link">
                best lists
              </Link>
              , and the{" "}
              <Link href="/checker" className="link">
                price checker
              </Link>{" "}
              tells you if a price you see is a good one.
            </p>
          </div>
        </section>

        <Questions items={questions} />

        <Sources
          items={[S.guidelines, S.foundation, S.training, S.plateau, S.weightLoss, S.older, S.adjustedWeight, S.intake, S.kidneysHealthy, S.kidneyDisease, S.perMeal, S.bigMeal]}
        />
      </div>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: `${SITE.name} protein calculator`,
          url: absolute("/calculator"),
          description,
          applicationCategory: "HealthApplication",
          operatingSystem: "Any",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        }}
      />
    </div>
  );
}
