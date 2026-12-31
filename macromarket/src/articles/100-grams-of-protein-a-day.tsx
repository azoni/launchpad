import { dayData } from "@/lib/catalog/day";
import { amountOf, fillDay, PRESETS, type Portion, type PresetId } from "@/lib/catalog/portions";
import { itemOfFood, type Shop } from "@/lib/catalog/shop";
import { dayName, dollars, grams, unitPrice } from "@/lib/format";
import { FOOD_BY_ID } from "@/lib/market/foods";
import { GOALS, LB_PER_KG, NUTRITION_SOURCES as S } from "@/lib/nutrition";
import { DATA_SOURCES } from "@/lib/sources";
import { amountText, calories, plate, portionsOf, toOrder } from "./figures";
import { Go, Rows, Src } from "./parts";
import type { Article } from "./types";

const TARGET = 100;

const DAYS: { id: PresetId; text: string }[] = [
  { id: "ordinary", text: "Eggs and milk in the morning, a chicken sandwich at noon, yogurt in between, pasta with beans in the evening." },
  { id: "meatless", text: "The same idea with more beans and dairy. It needs no powder." },
  { id: "ready", text: "A shake, a bar and things you can eat with a spoon. Convenient, and it shows on the receipt." },
];

const dayOf = (id: PresetId, shop: Shop) => {
  const portions = portionsOf(shop);
  const parts = fillDay(id, dayData(shop).portions, TARGET);
  return { portions, parts, sum: plate(portions, parts) };
};

/** One portion at the price in this week's ads, where there is one. */
function adCents(shop: Shop, p: Portion): number {
  const food = FOOD_BY_ID[p.id];
  const ad = food && itemOfFood(shop, food).ad;
  return ad ? Math.min(p.cents, (ad.per10 * p.protein) / 10) : p.cents;
}

const FROM_ONE = ["dried-beans", "eggs", "milk-low-fat", "chicken-breast", "greek-yogurt", "whey", "ground-beef", "bar", "shake"];

const MEN = "https://www.govinfo.gov/content/pkg/FR-2016-05-27/html/2016-11867.htm";

export const article: Article = {
  slug: "100-grams-of-protein-a-day",
  title: "100 grams of protein a day: what it looks like and what it costs",
  description:
    "Three days with 100 grams of protein, portion by portion: with ordinary groceries, without meat, and without cooking. With today's US prices for each.",
  lead: (shop) => {
    const [ordinary, meatless, ready] = DAYS.map((d) => dollars(dayOf(d.id, shop).sum.cents));
    return `With ordinary groceries it costs about ${ordinary} a day, without meat ${meatless}, and ${ready} if you never want to turn on the stove. It is less food than most people think: two eggs, two glasses of milk, a piece of chicken, a cup of beans and a cup of yogurt nearly get you there.`;
  },
  published: "2026-12-30",
  updated: "2026-12-30",
  more: ["how-much-protein-and-what-it-costs", "most-protein-for-a-dollar", "one-gram-of-protein-per-pound", "protein-after-training"],
  order: {
    title: "For the cupboard: the cheapest of each kind",
    rule: "From every aisle that needs no fridge, the product with the lowest list price in its maker's own shop.",
    pick: (shop) => toOrder(shop, 6, () => true, (i) => i.category),
  },
  sources: [
    DATA_SOURCES.averages,
    DATA_SOURCES.nutrients,
    S.guidelines,
    { name: "FDA: rule on nutrition labels, 2016, with the protein intake of American men", url: MEN },
  ],
  Body: ({ shop }) => {
    const portions = portionsOf(shop);
    const ordinary = dayOf("ordinary", shop);
    const withAds = Object.entries(ordinary.parts).reduce((a, [id, n]) => a + adCents(shop, portions[id]) * n, 0);
    const until = shop.byId.get("chicken-breast-boneless-skinless")!.ad?.date;
    const health = GOALS.find((g) => g.id === "health")!;
    const from = Math.round((TARGET / health.high) * LB_PER_KG);
    const to = Math.round((TARGET / health.low) * LB_PER_KG);
    return (
      <>
        <h2>Three days, portion by portion</h2>
        {DAYS.map(({ id, text }) => {
          const { parts, sum } = dayOf(id, shop);
          return (
            <section key={id}>
              <h3 className="mb-2">{PRESETS[id].label}</h3>
              <p className="mb-3">{text}</p>
              <Rows
                caption={`${PRESETS[id].label}: a day with 100 grams of protein`}
                head={["Portion", "Protein", "Price"]}
                rows={[
                  ...Object.entries(parts).map(([key, n]) => ({
                    name: portions[key].name,
                    href: portions[key].href,
                    note: amountText(portions[key], n),
                    cells: [grams(portions[key].protein * n), dollars(portions[key].cents * n)],
                  })),
                  { name: "Together", cells: [<b key="g">{grams(sum.protein)}</b>, <b key="c">{dollars(sum.cents)}</b>] },
                ]}
              />
            </section>
          );
        })}
        <p>
          Groceries stand at the average US price, bars and shakes at the middle of the makers' list prices. Vegetables, fruit, oil and everything else you eat come on top; bread, oats, nuts and
          vegetables add a few grams of protein that are not counted here.
        </p>
        {withAds < ordinary.sum.cents - 5 && until && (
          <p>
            Shopping by the ads makes it cheaper still. With the prices supermarkets advertise until {dayName(until)}, the ordinary day costs {dollars(withAds)} instead of{" "}
            {dollars(ordinary.sum.cents)}. <Go href="/this-week">See what is on sale this week</Go>.
          </p>
        )}

        <h2>100 grams from one food alone</h2>
        <p>Nobody should eat like this, but it shows what each food can do for you, and what else comes with it.</p>
        <Rows
          caption="How much of one food holds 100 grams of protein, what it costs and how many calories it has"
          head={["Food", "Calories", "Price"]}
          rows={FROM_ONE.flatMap((id) => {
            const p = portions[id];
            if (!p?.count) return [];
            const kcal = calories(shop, id);
            return [{ p, kcal, cents: (p.cents / p.protein) * TARGET, amount: amountOf(p.count, TARGET) }];
          })
            .sort((a, b) => a.cents - b.cents)
            .map(({ p, kcal, cents, amount }) => ({
              name: p.name,
              href: p.href,
              note: amount,
              cells: [(Math.round(kcal) * 10).toLocaleString("en-US"), <b key="c">{dollars(cents)}</b>],
            }))}
          note="Read it for the mix: beans and eggs keep the price down, chicken breast and yogurt keep the calories down."
        />

        <h2>Is 100 grams right for you?</h2>
        <p>
          The <Src href={S.guidelines.url}>US Dietary Guidelines</Src> name a goal of {health.low} to {health.high} grams of protein for each kilogram of body weight. 100 grams a day fit that goal
          if you weigh between {from} and {to} pounds. For your own weight, age and training <Go href="/calculator">the calculator</Go> does the sum, and{" "}
          <Go href="/blog/how-much-protein-and-what-it-costs">this guide</Go> explains the numbers behind it.
        </p>
        <p>
          You may be closer than you think. American men over 20 eat <Src href={MEN}>98.8 grams a day on average</Src>. Write down what you ate yesterday before you buy a powder.
        </p>

        <h2>How to spread it over the day</h2>
        <p>
          Three meals with 25 to 30 grams and a snack are the easy way. It does not have to be even: what counts is the sum of the day. A breakfast of toast and coffee has almost no protein, so
          that is usually the meal to change first. Two eggs and a glass of milk make {grams(portions.eggs.protein * 2 + portions["milk-low-fat"].protein)} for{" "}
          {unitPrice(portions.eggs.cents * 2 + portions["milk-low-fat"].cents)}.
        </p>
      </>
    );
  },
};
