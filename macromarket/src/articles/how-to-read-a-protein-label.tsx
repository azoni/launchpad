import { proteinShare } from "@/lib/catalog/products";
import { packSize, shortName } from "@/lib/catalog/words";
import { unitPrice } from "@/lib/format";
import { NUTRITION_SOURCES as S } from "@/lib/nutrition";
import { isPowder, middleOf, toOrder } from "./figures";
import { Go, Rows, Src } from "./parts";
import type { Article } from "./types";

const PERCENT = {
  name: "FDA: how to understand and use the Nutrition Facts label",
  url: "https://www.fda.gov/food/nutrition-facts-label/how-understand-and-use-nutrition-facts-label",
};
const CLAIMS = { name: "FDA rule on the words “good source”, “high” and “excellent source”, 21 CFR 101.54", url: "https://www.ecfr.gov/current/title-21/section-101.54" };
const ORDER = { name: "FDA: types of food ingredients, and how they are listed", url: "https://www.fda.gov/food/food-additives-and-gras-ingredients-information-consumers/types-food-ingredients" };
const COURT = { name: "Durnford v. MusclePharm, US Court of Appeals for the Ninth Circuit, October 12, 2018", url: "https://cdn.ca9.uscourts.gov/datastore/opinions/2018/10/12/16-15374.pdf" };
const SMALLER = {
  name: "The Vitamin Shoppe: Dymatize ISO 100, Gourmet Chocolate, seen December 30, 2026",
  url: "https://www.vitaminshoppe.com/p/dymatize-nutrition-iso-100-gourmet-chocolate-1-6-lb-powder/d4-1056",
};
const NSF = { name: "NSF Certified for Sport: what the mark means", url: "https://www.nsfsport.com/our-mark.php" };
const INFORMED = { name: "Informed Sport: frequently asked questions", url: "https://sport.wetestyoutrust.com/about/frequently-asked-questions" };

interface Facts {
  name: string;
  servings: number;
  size: string;
  calories: number;
  /** nutrient, amount, percentage of the Daily Value */
  rows: [string, string, string][];
}

/** Typical values. Nobody's product in particular. */
const LABELS: Facts[] = [
  {
    name: "Whey powder",
    servings: 74,
    size: "1 scoop (31 g)",
    calories: 120,
    rows: [
      ["Total Fat", "1.5 g", "2%"],
      ["Total Carbohydrate", "3 g", "1%"],
      ["Protein", "25 g", "50%"],
    ],
  },
  {
    name: "Collagen powder",
    servings: 41,
    size: "2 scoops (22 g)",
    calories: 80,
    rows: [
      ["Total Fat", "0 g", "0%"],
      ["Total Carbohydrate", "0 g", "0%"],
      ["Protein", "20 g", "0%"],
    ],
  },
];

/** The lines of a Nutrition Facts panel that matter here, laid out the way US packages print them. */
function Panel({ name, servings, size, calories, rows }: Facts) {
  return (
    <div>
      <p className="mb-2 font-bold">{name}</p>
      <div className="border-[3px] border-ink px-3 pt-3 pb-2 leading-snug">
        <p className="figure text-[2.3rem]">Nutrition Facts</p>
        <p className="mt-2 border-t border-ink pt-1.5">{servings} servings per container</p>
        <p className="flex flex-wrap justify-between gap-x-4 border-b-[9px] border-ink pb-1.5 font-bold">
          <span>Serving size</span> <span>{size}</span>
        </p>
        <p className="flex items-end justify-between gap-x-4 border-b-[5px] border-ink pt-2 pb-1.5 font-bold">
          <span>Calories</span> <span className="figure text-[2rem]">{calories}</span>
        </p>
        <table className="w-full text-left">
          <caption className="sr-only">{name}: amounts in a serving</caption>
          <thead>
            <tr className="text-[0.9rem]">
              <th scope="col" className="py-1">
                <span className="sr-only">Nutrient and amount</span>
              </th>
              <th scope="col" className="py-1 text-right">
                % Daily Value
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([nutrient, amount, percent]) => (
              <tr key={nutrient} className={nutrient === "Protein" ? "border-t-[5px] border-ink text-[1.2rem]" : "border-t border-ink"}>
                <th scope="row" className="py-1.5 font-normal">
                  <b>{nutrient}</b> {amount}
                </th>
                <td className="py-1.5 text-right font-bold">{percent}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Quality scores (PDCAAS) from one table, so that they were judged by the same yardstick. */
const SCORES: [string, number][] = [
  ["Whey or milk", 1],
  ["Soy isolate", 0.98],
  ["Pea concentrate", 0.89],
  ["Rice, cooked", 0.62],
  ["Chickpeas, cooked", 0.52],
  ["Collagen", 0],
];

const share = (protein: number, of: number) => Math.round((protein / of) * 100);

export const article: Article = {
  slug: "how-to-read-a-protein-label",
  title: "How to read a protein label",
  description: "Serving size, grams, the percentage beside the protein and the ingredient list: what each one tells you about a powder, bar or shake, with two example labels.",
  lead: () =>
    "Look at three numbers: the grams of protein in a serving, the number of servings, and the percentage of the Daily Value beside the protein. The first two tell you how much protein you are paying for. The third tells you how good it is, and it is the one most people skip.",
  published: "2026-12-30",
  updated: "2026-12-30",
  more: ["good-price-for-protein-powder", "whey-isolate-or-concentrate", "pea-soy-casein-or-whey", "are-protein-bars-and-shakes-worth-it"],
  order: {
    title: "Powders that are mostly protein",
    rule: "By their labels at least three quarters of the scoop is protein. Sorted by the makers' list prices, one of each brand.",
    pick: (shop) => toOrder(shop, 5, (i) => isPowder(i) && proteinShare(i)! >= 0.75),
  },
  sources: [S.label, PERCENT, CLAIMS, S.collagen, ORDER, COURT, NSF, INFORMED, SMALLER],
  Body: ({ shop }) => {
    const powders = shop.items.filter((i) => i.category === "whey-protein" && i.servingGrams).sort((a, b) => b.protein / b.servingGrams! - a.protein / a.servingGrams!);
    const three = [powders[0], powders[Math.floor(powders.length / 2)], powders.at(-1)!];
    return (
      <>
        <h2>Two labels that look alike</h2>
        <p>Both tubs say “protein” on the front. This is the back, shortened to the lines that matter here.</p>
        <figure className="article-wide">
          <div className="grid max-w-3xl gap-x-8 gap-y-6 sm:grid-cols-2">
            {LABELS.map((l) => (
              <Panel key={l.name} {...l} />
            ))}
          </div>
          <figcaption className="mt-2.5 text-[0.95rem] text-ink-soft">Typical values, not the label of one particular product.</figcaption>
        </figure>
        <p>25 grams and 20 grams sound close. The percentages are worlds apart: the whey counts in full, the collagen, on its own, not at all.</p>

        <h2>Start with the serving</h2>
        <p>Every number on the label stands for one serving. That can be one scoop or two, half a bottle or a whole one. Two short sums make different products comparable:</p>
        <ul>
          <li>
            <b>Protein divided by the weight of the serving</b> shows how much of a powder is protein. 25 grams in a 31 gram scoop are {share(25, 31)}%. The rest is sugar, starch, cocoa, sweetener and
            flavor.
          </li>
          <li>
            <b>Protein times the number of servings</b> shows how much is in the whole pack. That is the figure to hold against the price.
          </li>
        </ul>
        <Rows
          caption="How much of a powder is protein: the highest, the middle and the lowest share"
          head={["Powder", "Protein in a scoop", "Share"]}
          rows={three.map((i) => ({
            name: shortName(i),
            href: `/food/${i.id}`,
            note: packSize(i),
            cells: [`${i.protein} g in ${i.servingGrams} g`, <b key="s">{share(i.protein, i.servingGrams!)}%</b>],
          }))}
          note={`The highest, the middle and the lowest of the ${powders.length} whey and milk powders whose scoop weight we know.`}
        />

        <h2>The percentage most people skip</h2>
        <p>
          On a US label the grams count every kind of protein alike. The percentage beside them is <Src href={S.label.url}>corrected for quality</Src>: grams times a score between 0 and 1, held against
          a Daily Value of 50 grams. The score shows how well a protein covers the nine building blocks your body cannot make itself.
        </p>
        <Rows
          caption="The percentage of the Daily Value that 20 grams of protein should show, by source"
          head={["20 grams of protein from", "Score", "On the label"]}
          rows={SCORES.map(([name, score]) => ({ name, cells: [score.toFixed(2), <b key="p">{Math.round((20 * score * 100) / 50)}%</b>] }))}
          note={
            <>
              Scores from <Src href={S.collagen.url}>one published table</Src>. A maker's own test can come out a little different.
            </>
          }
        />
        <p>
          A quick check: with whey, milk or soy the percentage should be about twice the grams. If it is far lower, part of the protein comes from a weaker source. Collagen scores zero because one of
          the nine building blocks, tryptophan, is missing.
        </p>
        <p>
          Some packages leave the percentage out. They may not do that if they advertise their protein: with a claim such as “high in protein” <Src href={PERCENT.url}>it has to be there</Src>. The words
          are defined, too. <Src href={CLAIMS.url}>“Good source” means 10 to 19% of the Daily Value in a usual portion, “high” or “excellent source” at least 20%</Src>. So “high protein” starts at ten
          grams.
        </p>

        <h2>What the ingredient list adds</h2>
        <ul>
          <li>
            <b>The order.</b> Ingredients are listed <Src href={ORDER.url}>by weight, the largest first</Src>. In a bar that starts with syrup, the protein comes second.
          </li>
          <li>
            <b>Collagen or gelatin.</b> Common in bars. They raise the grams on the front and add nothing to the percentage on the back.
          </li>
          <li>
            <b>Glycine, taurine, creatine or glutamine inside the protein blend.</b> A maker may <Src href={S.label.url}>calculate protein from the nitrogen in a food</Src>, and these cheap additions
            contain nitrogen too. A federal appeals court described the trick in 2018: <Src href={COURT.url}>“inflating measurements of a supplement's protein content using non-protein substances”</Src>.
            It did not decide whether the company in that case had done it.
          </li>
        </ul>
        <p>We found no public test that shows how common this is in the United States. A normal percentage is a good sign, though not proof.</p>

        <h2>When the pack shrinks</h2>
        <p>
          New label, smaller pack: it happens. One store sells a tub of ISO 100 whey on a page whose <Src href={SMALLER.url}>address still says 1.6 pounds, while the tub holds 1.43</Src>. A price tag
          does not show that. The price of 10 grams of protein does, because it counts what is really in the pack. For whey powder the middle is {unitPrice(middleOf(shop, "whey-protein"))} at list price
          right now.
        </p>

        <h2>Seals, and what they check</h2>
        <ul>
          <li>
            <b>NSF Certified for Sport:</b> <Src href={NSF.url}>the contents match the label, none of 290 banned substances, no unsafe levels of contaminants</Src>.
          </li>
          <li>
            <b>Informed Sport:</b> <Src href={INFORMED.url}>every batch is tested for more than 285 substances banned in sports before it is sold</Src>. The program's description says nothing about lead
            or about the amount of protein.
          </li>
        </ul>
        <p>No law asks for a seal, and a powder without one can be just as good. With a seal, somebody outside the company has looked.</p>

        <h2>The label in one minute</h2>
        <ol>
          <li>Divide the protein by the weight of the serving. For a whey powder, three quarters or more is good.</li>
          <li>Look at the percentage. It should be about twice the grams.</li>
          <li>Read the first three ingredients.</li>
          <li>
            Divide the price by all the protein in the pack. <Go href="/checker">The price checker</Go> does it for you and tells you whether the price is good.
          </li>
        </ol>
      </>
    );
  },
};
