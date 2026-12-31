import { dayData } from "@/lib/catalog/day";
import { amountOf } from "@/lib/catalog/portions";
import { dollars, monthName, unitPrice } from "@/lib/format";
import { GOALS, gramsFor, LB_PER_KG, NUTRITION_SOURCES as S } from "@/lib/nutrition";
import { DATA_SOURCES } from "@/lib/sources";
import { calories, costs, portionsOf, toOrder } from "./figures";
import { Go, Rows, Src } from "./parts";
import type { Article } from "./types";

const UNCHANGED = {
  name: "FactCheck.org: Americans don't need “dramatically” more protein, February 3, 2026",
  url: "https://www.factcheck.org/2026/02/americans-dont-need-dramatically-more-protein-despite-officials-claims/",
};
const DISPUTED = { name: "Pasiakos and others: perspectives on the protein recommendations, Journal of Nutrition, 2026", url: "https://doi.org/10.1016/j.tjnut.2026.101754" };
const DIETS = { name: "Wycherley and others: high-protein diets with the same calories, 24 trials, American Journal of Clinical Nutrition, 2012", url: "https://doi.org/10.3945/ajcn.112.044321" };
const GLP1 = { name: "Four US societies on eating during GLP-1 treatment, American Journal of Clinical Nutrition, 2025", url: "https://doi.org/10.1016/j.ajcnut.2025.04.023" };
const LABEL_VALUE = { name: "FDA: rule on nutrition labels, 2016, with the value for pregnant and nursing women", url: "https://www.govinfo.gov/content/pkg/FR-2016-05-27/html/2016-11867.htm" };
const KIDNEYS = {
  name: "National Institute of Diabetes and Digestive and Kidney Diseases: kidney disease statistics",
  url: "https://www.niddk.nih.gov/health-information/health-statistics/kidney-disease",
};

const goalOf = (id: string) => GOALS.find((g) => g.id === id)!;
const HEALTH = goalOf("health");
const TRAIN = goalOf("train");
const FLOOR = goalOf("minimum");

/** close to the average American adult */
const EXAMPLE = 180;
const WEIGHTS = [120, 140, 160, 180, 200, 220];
const MORE = ["dried-beans", "milk-low-fat", "eggs", "chicken-breast", "greek-yogurt", "whey", "bar", "shake"];

/** Body weight that counts, by the European advice: the weight at a BMI of 25 plus a quarter of what is above it. */
function adjusted(pounds: number, inches: number): number {
  const at25 = 25 * (inches * 0.0254) ** 2 * LB_PER_KG;
  return pounds <= at25 ? pounds : at25 + (pounds - at25) / 4;
}

export const article: Article = {
  slug: "how-much-protein-and-what-it-costs",
  title: "How much protein do you need a day, and what does it cost?",
  description: "Grams of protein a day for your weight: the minimum, the goal in the US Dietary Guidelines and the advice if you train, with the cost at today's grocery prices.",
  lead: (shop) => {
    const { low, high } = gramsFor(EXAMPLE, HEALTH);
    const { mix } = dayData(shop);
    return `The current US goal is ${HEALTH.low} to ${HEALTH.high} grams for every kilogram you weigh. At ${EXAMPLE} pounds that is ${low} to ${high} grams a day, which costs about ${costs(low, mix)} to ${costs(high, mix)} in ordinary groceries. The minimum is lower, and most adults already eat more than that.`;
  },
  published: "2026-12-30",
  updated: "2026-12-30",
  more: ["one-gram-of-protein-per-pound", "100-grams-of-protein-a-day", "most-protein-for-a-dollar", "protein-after-training"],
  order: {
    title: "For the cupboard: the cheapest of each kind",
    rule: "From every aisle that needs no fridge, the product with the lowest list price in its maker's own shop.",
    pick: (shop) => toOrder(shop, 6, () => true, (i) => i.category),
  },
  sources: [
    S.guidelines,
    S.foundation,
    UNCHANGED,
    DISPUTED,
    S.training,
    S.intake,
    S.older,
    DIETS,
    GLP1,
    S.adjustedWeight,
    LABEL_VALUE,
    S.kidneyDisease,
    KIDNEYS,
    S.kidneysHealthy,
    DATA_SOURCES.averages,
  ],
  Body: ({ shop }) => {
    const { mix, month } = dayData(shop);
    const portions = portionsOf(shop);
    const average = Math.round(EXAMPLE / LB_PER_KG);
    const gap = gramsFor(EXAMPLE, HEALTH).low - average;
    const yogurt = portions["greek-yogurt"];
    return (
      <>
        <h2>Grams a day for your weight</h2>
        <Rows
          caption="Protein a day by body weight: minimum, goal and advice for people who train, with the cost of the goal"
          head={["Your weight", "Goal", "If you train", "The goal costs"]}
          rows={WEIGHTS.map((w) => {
            const goal = gramsFor(w, HEALTH);
            const train = gramsFor(w, TRAIN);
            return {
              name: `${w} lb`,
              note: `minimum ${gramsFor(w, FLOOR).low} g`,
              cells: [`${goal.low} to ${goal.high} g`, `${train.low} to ${train.high} g`, <b key="c">{`${costs(goal.low, mix)} to ${costs(goal.high, mix)}`}</b>],
            };
          })}
          note={
            <>
              Cost a day for <Go href="/price-index">a mix of ten ordinary foods</Go> at average US prices in {monthName(month)}.
            </>
          }
        />
        <p>
          <Go href="/calculator">The calculator</Go> works it out for your exact weight, age and training, and shows what a day of food for it could look like.
        </p>

        <h2>Where the three numbers come from</h2>
        <ul>
          <li>
            <b>The minimum: {FLOOR.low} grams per kilogram.</b> This is the recommended dietary allowance, <Src href={S.foundation.url}>“the lowest intake that maintains equilibrium in most healthy adults”</Src>.
            It keeps you from running short. It <Src href={UNCHANGED.url}>has not been raised</Src>, whatever you may have read.
          </li>
          <li>
            <b>
              The goal: {HEALTH.low} to {HEALTH.high} grams.
            </b>{" "}
            New in the <Src href={S.guidelines.url}>Dietary Guidelines of January 2026</Src>. It rests <Src href={S.foundation.url}>mostly on trials with people who were losing weight</Src>, and some
            nutrition scientists say <Src href={DISPUTED.url}>that is not enough evidence for one number for everybody</Src>.
          </li>
          <li>
            <b>
              If you train: {TRAIN.low} to {TRAIN.high} grams.
            </b>{" "}
            The advice of the <Src href={S.training.url}>International Society of Sports Nutrition</Src>. In studies most of the benefit was reached at 1.6, as{" "}
            <Go href="/blog/one-gram-of-protein-per-pound">the guide to the gram-per-pound rule</Go> explains.
          </li>
        </ul>

        <h2>You may be nearly there</h2>
        <p>
          American adults eat <Src href={S.foundation.url}>about 1 gram per kilogram a day</Src> on average. At {EXAMPLE} pounds that is {average} grams, and the lower end of the goal is only {gap}{" "}
          grams away. {yogurt && `A cup of plain Greek yogurt closes that gap for ${dollars(yogurt.cents / 0.75)}. `}Three eggs do it for {unitPrice(portions.eggs.cents * 3)}. Write down what you eat on one ordinary day before you buy
          anything.
        </p>

        <h2>When another number applies</h2>
        <ul>
          <li>
            <b>Over 65:</b> <Src href={S.older.url}>1.0 to 1.2 grams per kilogram</Src>, and at least 1.2 if you exercise.
          </li>
          <li>
            <b>Losing weight:</b> stay at 1.2 to 1.6. In <Src href={DIETS.url}>24 trials that kept the calories equal</Src>, people on more protein lost about a pound less of lean mass over twelve weeks.
          </li>
          <li>
            <b>On a GLP-1 medicine:</b> four US societies suggest <Src href={GLP1.url}>80 to 120 grams a day</Src> as a simple target. European advice asks for{" "}
            <Src href={S.adjustedWeight.url}>at least 60</Src>. Settle your number with the people who prescribe the medicine.
          </li>
          <li>
            <b>Carrying a lot of extra weight:</b> the table runs too high for you. <Src href={S.adjustedWeight.url}>European advice</Src> takes your weight at a BMI of 25 and adds a quarter of the rest.
            At 5 feet 6 inches and 250 pounds you would look up {Math.round(adjusted(250, 66) / 10) * 10} pounds.
          </li>
          <li>
            <b>Pregnant or nursing:</b> US labels for this group use <Src href={LABEL_VALUE.url}>71 grams a day</Src>. Ask your doctor or midwife what fits you.
          </li>
          <li>
            <b>Kidney disease:</b> the medical guideline advises <Src href={S.kidneyDisease.url}>0.8 grams per kilogram, and not more than 1.3</Src>. <Src href={KIDNEYS.url}>More than 1 in 7 US adults</Src> have
            chronic kidney disease. If you are one of them, or have diabetes or high blood pressure and don't know your kidney values, ask before you eat more protein.
          </li>
        </ul>

        <h2>Can it be too much?</h2>
        <p>
          The United States has <Src href={S.foundation.url}>no official upper limit</Src>. In <Src href={S.kidneysHealthy.url}>28 trials with healthy adults</Src>, the longest of them two years, more
          protein did not harm the kidneys. But for most people nothing is gained above 2 grams per kilogram. It costs money, and it takes the place of other food you need.
        </p>

        <h2>What 30 grams more a day cost in a month</h2>
        <p>If you do want to eat more, this is what the step costs, depending on where the protein comes from.</p>
        <Rows
          caption="The cost of 30 more grams of protein a day for a month, by food"
          head={["From", "Calories a day", "A month"]}
          rows={MORE.flatMap((id) => portions[id] ?? [])
            .sort((a, b) => a.cents / a.protein - b.cents / b.protein)
            .map((p) => ({
              name: p.name,
              href: p.href,
              note: amountOf(p.count!, 30).replace(/^[^,]+/, "$& a day"),
              cells: [Math.round((calories(shop, p.id) * 3) / 10) * 10, <b key="c">{dollars((p.cents / p.protein) * 900)}</b>],
            }))}
          note="30 days. Groceries at the average US price, powder, bars and shakes at the middle of the makers' list prices."
        />
        <p>
          More on the cheap end of this list: <Go href="/blog/most-protein-for-a-dollar">the foods that give the most protein for a dollar</Go>.
        </p>
      </>
    );
  },
};
