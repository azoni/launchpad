import type { Priced } from "@/lib/catalog/prices";
import { packSize, shortName } from "@/lib/catalog/words";
import { dollars, unitPrice } from "@/lib/format";
import { against, middleOf, powderKind, toOrder } from "./figures";
import { Go, Rows, Src } from "./parts";
import type { Article } from "./types";

const DAIRY = { name: "US Dairy Export Council: US dairy proteins, 2025, figure 2", url: "https://www.thinkusadairy.org/assets/documents/en_2025-US-Dairy-Proteins.pdf" };
const LACTOSE = {
  name: "National Institute of Diabetes and Digestive and Kidney Diseases: eating with lactose intolerance",
  url: "https://www.niddk.nih.gov/health-information/digestive-diseases/lactose-intolerance/eating-diet-nutrition",
};
const REVIEW = { name: "Castro and others: concentrate, isolate and hydrolyzed whey compared, a review of eight trials, Nutrients, 2019", url: "https://doi.org/10.3390/nu11092047" };
const TRIAL = { name: "Lockwood and others: kinds of whey during eight weeks of training, Journal of the American College of Nutrition, 2017", url: "https://doi.org/10.1080/07315724.2016.1140094" };
const ORDER = { name: "FDA: types of food ingredients, and how they are listed", url: "https://www.fda.gov/food/food-additives-and-gras-ingredients-information-consumers/types-food-ingredients" };
const JUNE = { name: "USDA Dairy Market News, June 12, 2026 (copy at CLAL)", url: "https://www.clal.it/upload/2026-06-12-ams_1053.pdf" };
const DECEMBER = { name: "USDA Dairy Market News, December 18, 2026 (copy at CLAL)", url: "https://www.clal.it/upload/2026-12-18-ams_1053.pdf" };

/** One maker, both kinds: the fairest comparison there is. */
const PAIRS: [concentrate: string, isolate: string][] = [
  ["nutricost-whey-protein-concentrate-5lb", "nutricost-whey-protein-isolate-unflavored"],
  ["rule-1-whey-protein-chocolate-fudge", "rule-1-r1-protein-isolate-5lb"],
];

export const article: Article = {
  slug: "whey-isolate-or-concentrate",
  title: "Whey isolate or concentrate: is the pure one worth the money?",
  description:
    "Isolate is about 90% protein, concentrate about 80%. What that means for lactose, calories, muscle and the price of 10 grams of protein, with today's prices.",
  lead: (shop) => {
    const [concentrate, isolate] = PAIRS[0].map((id) => shop.byId.get(id)!);
    const price =
      concentrate.price && isolate.price
        ? ` And the price? Per gram of protein, ${isolate.brand}'s plain isolate costs ${against(isolate.price.per10, concentrate.price.per10)} its concentrate.`
        : "";
    return `For most people concentrate is enough. Isolate is purer, about 90% protein instead of 80%, with hardly any milk sugar and fat. That helps if milk upsets your stomach or if you count every calorie. For muscle, trials show no advantage.${price}`;
  },
  published: "2026-12-30",
  updated: "2026-12-30",
  more: ["pea-soy-casein-or-whey", "good-price-for-protein-powder", "how-to-read-a-protein-label", "why-is-protein-powder-so-expensive"],
  order: {
    title: "Three of each, the cheapest first",
    rule: "Isolates and concentrates with the lowest list prices in the makers' own shops, one of each brand and kind.",
    pick: (shop) =>
      (["isolate", "whey"] as const).flatMap((kind) => toOrder(shop, 3, (i) => powderKind(i) === kind)).sort((a, b) => a.price!.per10 - b.price!.per10),
  },
  sources: [DAIRY, REVIEW, TRIAL, LACTOSE, ORDER, JUNE, DECEMBER],
  Body: ({ shop }) => {
    const pairs = PAIRS.map((ids) => ids.map((id) => shop.byId.get(id)!)).filter((pair) => pair.every((i) => i.price));
    const whey = shop.items.filter((i) => i.category === "whey-protein" && powderKind(i) !== "casein" && i.servingGrams);
    const shareOf = (items: Priced[]) => items.map((i) => (i.protein / i.servingGrams!) * 100).sort((a, b) => a - b);
    const shares = shareOf(whey);
    const isolates = shareOf(whey.filter((i) => powderKind(i) === "isolate"));
    return (
      <>
        <h2>What is in it</h2>
        <p>
          Both are made from the same liquid that is left over from making cheese. For concentrate it is filtered until about 80% of the powder is protein. For isolate it is filtered further, and
          nearly all of the milk sugar and fat stay behind.
        </p>
        <Rows
          caption="Protein, lactose and fat in whey protein concentrate and isolate"
          head={["Share of the powder", "Concentrate", "Isolate"]}
          rows={[
            { name: "Protein", cells: ["80 to 82%", "90 to 92%"] },
            { name: "Lactose, the milk sugar", cells: ["4 to 10%", "0.5 to 1%"] },
            { name: "Fat", cells: ["4 to 8%", "0.5 to 1%"] },
          ]}
          note={
            <>
              Plain powder, before flavor and sweetener. Source: <Src href={DAIRY.url}>US Dairy Export Council</Src>.
            </>
          }
        />

        <h2>If milk upsets your stomach</h2>
        <p>
          A 30 gram scoop of concentrate holds one to three grams of lactose, a scoop of isolate a third of a gram at most. A cup of milk has about twelve, and{" "}
          <Src href={LACTOSE.url}>many people with lactose intolerance have no symptoms or mild ones up to that amount</Src>, says the National Institutes of Health. So concentrate is often fine, but if
          you react to small amounts, isolate is the safer choice. With an allergy to milk protein neither is.
        </p>

        <h2>If you count calories</h2>
        <p>
          25 grams of protein from plain isolate bring about 110 calories, from plain concentrate about 130. Over a month of daily scoops that is 600 calories, or one meal. Flavored tubs
          differ more than that between brands, so read the label and not the word on the front.
        </p>

        <h2>If you want muscle</h2>
        <p>
          Then it makes no difference that anybody has been able to measure. <Src href={REVIEW.url}>A review of eight trials with 246 athletes</Src> looked at concentrate, isolate and hydrolyzed whey
          separately, and none of the three stood out for lean mass. In <Src href={TRIAL.url}>a trial with 56 trained men</Src>, concentrate did as well over eight weeks as the hydrolyzed kind, which
          is broken down even further and costs more. What counts is <Go href="/blog/how-much-protein-and-what-it-costs">how much protein you eat in a day</Go>.
        </p>

        <h2>What the difference costs</h2>
        <p>Compare the same maker, plain or in the same flavor, by the price of the protein:</p>
        <Rows
          caption="Concentrate and isolate from the same maker"
          head={["Tub", "List price"]}
          unit="10 g of protein"
          rows={pairs.flatMap((pair) =>
            pair.map((i) => ({
              name: shortName(i),
              href: `/food/${i.id}`,
              note: `${packSize(i)}, ${i.protein} g a scoop`,
              cells: [dollars(i.price!.cents)],
              unit: unitPrice(i.price!.per10),
            })),
          )}
        />
        {pairs.map(([concentrate, isolate]) => (
          <p key={isolate.id}>
            {isolate.brand}: the protein in the isolate costs {against(isolate.price!.per10, concentrate.price!.per10)} that in the concentrate.
          </p>
        ))}
        <p>
          That can change soon. In June 2026 makers paid <Src href={JUNE.url}>about $13 for a pound of concentrate and $14 for isolate</Src>. By December concentrate had fallen to{" "}
          <Src href={DECEMBER.url}>between $5 and $7.50, while isolate was mostly in the $11s and $12s</Src>. If the tubs follow, concentrate should become the better buy.
        </p>

        <h2>How to tell what is in the tub</h2>
        <ul>
          <li>
            <b>Read the first ingredient.</b> Ingredients are listed <Src href={ORDER.url}>by weight, the largest first</Src>. “Whey protein concentrate” in first place means that is most of what you
            pay for, even if the front says isolate.
          </li>
          <li>
            <b>Divide the protein by the weight of the scoop.</b> 25 grams in a 30 gram scoop are 83%. In the {shares.length} whey tubs we track it runs from {Math.round(shares[0])}% to{" "}
            {Math.round(shares.at(-1)!)}%, and the isolates start at {Math.round(isolates[0])}%.
          </li>
          <li>
            <b>Then look at the price of 10 grams.</b> The middle of all whey powders is {unitPrice(middleOf(shop, "whey-protein"))} at list price. <Go href="/category/whey-protein">All of them, sorted</Go>.
          </li>
        </ul>
      </>
    );
  },
};
