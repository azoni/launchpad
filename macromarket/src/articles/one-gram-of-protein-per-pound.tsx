import { dayData } from "@/lib/catalog/day";
import type { Shop } from "@/lib/catalog/shop";
import { wholeDollars } from "@/lib/format";
import { LB_PER_KG, NUTRITION_SOURCES as S } from "@/lib/nutrition";
import { DATA_SOURCES } from "@/lib/sources";
import { middleOf, toOrder } from "./figures";
import { Go, Rows, Src } from "./parts";
import type { Article } from "./types";

const NO_STOP = { name: "Tagawa and others: protein and lean mass in 105 studies, Nutrition Reviews, 2020", url: "https://doi.org/10.1093/nutrit/nuaa104" };
const DIETING = { name: "Longland and others: more protein during a hard diet with training, American Journal of Clinical Nutrition, 2016", url: "https://doi.org/10.3945/ajcn.115.119339" };
const UNTRAINED = { name: "Hudson and others: eating more protein than the minimum, Advances in Nutrition, 2020", url: "https://doi.org/10.1093/advances/nmz106" };
const REAL_WEIGHT = { name: "Four US societies on eating during GLP-1 treatment, American Journal of Clinical Nutrition, 2025", url: "https://doi.org/10.1016/j.ajcnut.2025.04.023" };

/** Where extra protein stopped adding lean mass, in grams per kilogram and per pound a day. */
const PLATEAU = 1.62;
const PER_POUND = PLATEAU / LB_PER_KG;

const EXAMPLE = 180;
const WEIGHTS = [140, 160, 180, 200, 220];

export const enough = (pounds: number) => Math.round(pounds * PER_POUND);
const extra = (pounds: number) => pounds - enough(pounds);
/** What the extra grams cost in 30 days, in whole dollars. */
export const month = (pounds: number, per10: number) => wholeDollars(Math.round((extra(pounds) * 3 * per10) / 100) * 100);

export const article: Article = {
  slug: "one-gram-of-protein-per-pound",
  title: "Do you need one gram of protein per pound of body weight?",
  description: "What 49 training studies found, why the popular rule sits at the very top of the range, and what the extra grams cost a month at today's prices.",
  lead: (shop: Shop) =>
    `No. In the best known review of training studies, more protein stopped adding muscle at about ${PER_POUND.toFixed(2)} grams per pound. One gram per pound is the top end of the range around that number. At ${EXAMPLE} pounds the difference is ${extra(EXAMPLE)} grams a day, or about ${month(EXAMPLE, dayData(shop).mix)} a month in groceries.`,
  published: "2026-12-30",
  updated: "2026-12-30",
  more: ["how-much-protein-and-what-it-costs", "protein-after-training", "100-grams-of-protein-a-day", "why-is-protein-powder-so-expensive"],
  order: {
    title: "For the cupboard: the cheapest of each kind",
    rule: "From every aisle that needs no fridge, the product with the lowest list price in its maker's own shop.",
    pick: (shop) => toOrder(shop, 6, () => true, (i) => i.category),
  },
  sources: [S.plateau, NO_STOP, UNTRAINED, S.training, DIETING, REAL_WEIGHT, S.adjustedWeight, S.kidneysHealthy, S.kidneyDisease, DATA_SOURCES.averages],
  Body: ({ shop }) => {
    const { mix } = dayData(shop);
    const whey = middleOf(shop, "whey-protein");
    return (
      <>
        <h2>What 49 studies found</h2>
        <p>
          In 2018 a group of researchers put together <Src href={S.plateau.url}>49 trials with 1,863 people</Src> who lifted weights for at least six weeks, some with extra protein and some without.
          Up to 1.62 grams per kilogram a day, more protein went with more lean mass. Beyond that it no longer did. In pounds that is {PER_POUND.toFixed(2)} grams per pound.
        </p>
        <p>
          The number is not exact. The authors give a range from 1.03 to 2.20 grams per kilogram, which is 0.47 to 1.00 grams per pound. So one gram per pound is where the range ends. They do write that
          this much <Src href={S.plateau.url}>“may be prudent”</Src> for people who want to get everything out of their training.
        </p>
        <p>
          A later review of <Src href={NO_STOP.url}>105 studies</Src> found no hard stop, only smaller and smaller steps: above 1.3 grams per kilogram, each extra gram added about a third of what it
          added below.
        </p>

        <h2>How much muscle is it about?</h2>
        <p>
          In those 49 trials the training itself added 1.1 kilograms of lean mass, about two and a half pounds, in an average of 13 weeks. The extra protein added another 0.3 kilograms, or two thirds of a
          pound. Without training and without a diet, <Src href={UNTRAINED.url}>eating more than the minimum made no measurable difference</Src>. The hours in the gym matter far more than the last
          scoop.
        </p>

        <h2>What the last quarter costs</h2>
        <Rows
          caption="The extra cost of one gram of protein per pound, by body weight"
          head={["Your weight", "Extra a day", "Groceries, a month", "Whey, a month"]}
          rows={WEIGHTS.map((w) => ({
            name: `${w} lb`,
            note: `${enough(w)} g or ${w} g`,
            cells: [`${extra(w)} g`, <b key="g">{month(w, mix)}</b>, <b key="w">{month(w, whey)}</b>],
          }))}
          note={
            <>
              From {PER_POUND.toFixed(2)} to 1 gram per pound, for 30 days. Groceries: <Go href="/price-index">a mix of ten foods</Go> at average US prices. Whey: the middle of the makers' list prices.
            </>
          }
        />

        <h2>When more makes sense</h2>
        <ul>
          <li>
            <b>You are lean, you lift and you diet hard.</b> The <Src href={S.training.url}>International Society of Sports Nutrition</Src> names 2.3 to 3.1 grams per kilogram for this case, more than a
            gram per pound. In <Src href={DIETING.url}>a four-week trial with 40 young men</Src> who ate about 40% fewer calories and trained six days a week, those with 2.4 grams per kilogram gained
            1.2 kilograms of lean mass, those with 1.2 grams hardly any.
          </li>
          <li>
            <b>It keeps you full, and the money does not matter.</b> For healthy adults <Src href={S.kidneysHealthy.url}>trials of up to two years</Src> found no harm to the kidneys. With kidney disease
            the advice is <Src href={S.kidneyDisease.url}>not more than 1.3 grams per kilogram</Src>.
          </li>
          <li>
            <b>You like a rule you can do in your head.</b> Then use it as a ceiling. A day with 20 or 30 grams less costs you nothing.
          </li>
        </ul>

        <h2>If you carry extra weight</h2>
        <p>
          Then the rule overshoots by a lot, because it counts every pound, fat included. At 250 pounds it would ask for 250 grams a day. US advice on weight loss warns that{" "}
          <Src href={REAL_WEIGHT.url}>using your real weight “can significantly overestimate protein requirements”</Src>. Use the weight you are aiming for instead.
        </p>

        <h2>What to aim for</h2>
        <p>
          If you train, 0.7 to 0.8 grams per pound of your target weight cover you well. If you don't, <Go href="/blog/how-much-protein-and-what-it-costs">less is enough</Go>. Before you decide
          that you need a powder, look at <Go href="/blog/100-grams-of-protein-a-day">what a day with 100 grams looks like</Go>.
        </p>
      </>
    );
  },
};
