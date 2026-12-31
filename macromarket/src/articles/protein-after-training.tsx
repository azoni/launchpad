import { amountOf, type Portion } from "@/lib/catalog/portions";
import type { Shop } from "@/lib/catalog/shop";
import { dollars, inWords, unitPrice } from "@/lib/format";
import { NUTRITION_SOURCES as S } from "@/lib/nutrition";
import { DATA_SOURCES } from "@/lib/sources";
import { amountText, calories, isPowder, portionsOf, toOrder } from "./figures";
import { Go, Rows, Src } from "./parts";
import type { Article } from "./types";

const BEFORE_AFTER = { name: "Schoenfeld and others: protein before or after training, PeerJ, 2017", url: "https://doi.org/10.7717/peerj.2825" };
const TWENTY = { name: "Moore and others: how much protein after leg training, American Journal of Clinical Nutrition, 2009", url: "https://doi.org/10.3945/ajcn.2008.26401" };
const FORTY = { name: "Macnaughton and others: 20 or 40 grams after training the whole body, Physiological Reports, 2016", url: "https://doi.org/10.14814/phy2.12893" };
const NIGHT = { name: "Joy and others: casein by day or by night, Journal of the International Society of Sports Nutrition, 2018", url: "https://doi.org/10.1186/s12970-018-0228-9" };
const REST = { name: "Hudson and others: eating more protein than the minimum, Advances in Nutrition, 2020", url: "https://doi.org/10.1093/advances/nmz106" };

const PORTION = 25;
const FOODS = ["milk-low-fat", "eggs", "chicken-breast", "cottage-cheese", "greek-yogurt", "whey", "plant", "bar", "shake"];
/** three workouts a week, in a month */
const WORKOUTS = 13;

/** the ways to get a portion of protein that have a price today, cheapest first */
export const waysOf = (shop: Shop): Portion[] => {
  const p = portionsOf(shop);
  return FOODS.flatMap((id) => p[id] ?? []).sort((a, b) => cents(a) - cents(b));
};
export const cents = (p: Portion) => (p.cents / p.protein) * PORTION;
export const amount = (p: Portion) => (p.count ? amountOf(p.count, PORTION) : amountText(p, Math.round(PORTION / p.protein)));

export const article: Article = {
  slug: "protein-after-training",
  title: "Protein after training: how soon, how much, and what it costs",
  description: "Studies did not confirm the half-hour rule. How much protein after a workout is enough, and what 25 grams of it cost from milk, eggs, powder and shakes.",
  lead: (shop: Shop) => {
    const p = portionsOf(shop);
    return `There is no rush. What counts is the protein of the whole day, and training keeps your muscles ready for it for hours. If you like to eat right away, 25 grams come from three glasses of milk for ${unitPrice(cents(p["milk-low-fat"]))} or from a ready-made shake for ${dollars(cents(p.shake))}.`;
  },
  published: "2026-12-30",
  updated: "2026-12-30",
  more: ["how-much-protein-and-what-it-costs", "are-protein-bars-and-shakes-worth-it", "one-gram-of-protein-per-pound", "pea-soy-casein-or-whey"],
  order: {
    title: "Powders and shakes that cost the least",
    rule: "Three of each with the lowest list prices in the makers' own shops, one of each brand.",
    pick: (shop) => [...toOrder(shop, 3, isPowder), ...toOrder(shop, 3, (i) => i.category === "rtd-shakes")],
  },
  sources: [S.timing, BEFORE_AFTER, TWENTY, FORTY, S.bigMeal, S.perMeal, S.training, NIGHT, REST, DATA_SOURCES.averages, DATA_SOURCES.nutrients],
  Body: ({ shop }) => {
    const p = portionsOf(shop);
    const ways = waysOf(shop);
    return (
      <>
        <h2>Is there a half-hour window?</h2>
        <p>
          The idea is that a workout opens a short window and protein that comes later is wasted. <Src href={S.timing.url}>A review of 23 studies with 525 people</Src> looked for it. At first sight
          protein close to training helped a little. Once the authors counted how much protein each group ate in total, the advantage was gone.
        </p>
        <p>
          In <Src href={BEFORE_AFTER.url}>a trial from 2017</Src>, 21 trained men took 25 grams of protein either right before or right after every workout. After ten weeks both groups had done equally
          well. The authors think the useful time “may be as wide as several hours or perhaps more”. If you ate lunch at noon and trained at five, dinner is soon enough.
        </p>

        <h2>How much at once?</h2>
        <p>
          20 to 40 grams, says the <Src href={S.training.url}>International Society of Sports Nutrition</Src>. That is an ordinary meal. 20 grams were enough in{" "}
          <Src href={TWENTY.url}>a small study after leg training</Src>. After a workout for the whole body, muscles <Src href={FORTY.url}>built protein about 20% faster after 40 grams</Src> than
          after 20.
        </p>
        <p>
          More is not wasted, by the way. The amount your gut can take in is <Src href={S.perMeal.url}>“virtually unlimited”</Src>, and after{" "}
          <Src href={S.bigMeal.url}>a meal with 100 grams</Src> the muscles of the people tested were still building twelve hours later.
        </p>

        <h2>25 grams of protein, {inWords(ways.length)} ways</h2>
        <Rows
          caption="Price and calories of 25 grams of protein after training"
          head={["From", "Calories", "Price"]}
          rows={ways.map((x) => ({
            name: x.name,
            href: x.href,
            note: amount(x),
            cells: [Math.round((calories(shop, x.id) * PORTION) / 100) * 10, <b key="c">{dollars(cents(x))}</b>],
          }))}
          note="Groceries at the average US price, powders, bars and shakes at the middle of the makers' list prices."
        />
        <p>
          The bottle from the fridge at the gym is the most expensive habit on this list. With three workouts a week, your own scoop in a shaker saves {dollars((cents(p.shake) - cents(p.whey)) * WORKOUTS)}{" "}
          a month, and eating eggs at home saves {dollars((cents(p.shake) - cents(p.eggs)) * WORKOUTS)}.
        </p>

        <h2>Protein before bed</h2>
        <p>
          Casein at night has a reputation of its own because it is digested slowly. In <Src href={NIGHT.url}>a ten-week trial</Src> 13 men had 35 grams of it either by day or at night, with the same
          total. There was no difference. A late snack helps if it brings you to your number for the day. The time on the clock makes no difference.
        </p>

        <h2>On days without training</h2>
        <p>
          Protein alone does not build muscle. In <Src href={REST.url}>a review of 18 trials</Src>, those who neither trained nor dieted gained no lean mass from eating more than the minimum. It takes the
          workout.
          On rest days aim for the same total as always, and don't bother with a shake if your meals already add up. <Go href="/blog/how-much-protein-and-what-it-costs">How much that is for your weight</Go>.
        </p>
      </>
    );
  },
};
