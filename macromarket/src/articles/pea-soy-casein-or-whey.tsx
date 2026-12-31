import { shortName } from "@/lib/catalog/words";
import { unitPrice } from "@/lib/format";
import { NUTRITION_SOURCES as S } from "@/lib/nutrition";
import { listed, middle, powderKind, type PowderKind, toOrder } from "./figures";
import { Go, Rows, Src } from "./parts";
import type { Article } from "./types";

const KINDS: { kind: PowderKind; name: string; text: string }[] = [
  { kind: "pea", name: "Pea", text: "yellow peas, usually plain" },
  { kind: "casein", name: "Casein", text: "the slow part of milk protein" },
  { kind: "whey", name: "Whey", text: "concentrate and blends" },
  { kind: "isolate", name: "Whey isolate", text: "filtered further" },
  { kind: "blend", name: "Plant blends", text: "pea with rice, seeds or soy" },
  { kind: "seed", name: "Hemp and pumpkin", text: "ground seeds, partly defatted" },
];

const VEGAN = { name: "Hevia-Larraín and others: vegans and omnivores in twelve weeks of training, Sports Medicine, 2021", url: "https://doi.org/10.1007/s40279-021-01434-9" };
const SOY = { name: "Messina and others: soy against whey, nine trials, International Journal of Sport Nutrition, 2018", url: "https://doi.org/10.1123/ijsnem.2018-0071" };
const PLANT = { name: "Lim and others: animal and plant protein, a review of 16 trials, Nutrients, 2021", url: "https://doi.org/10.3390/nu13020661" };
const NIGHT = { name: "Joy and others: casein by day or by night, Journal of the International Society of Sports Nutrition, 2018", url: "https://doi.org/10.1186/s12970-018-0228-9" };
const COLLAGEN = { name: "McKendry and others: whey, pea and collagen in older men, American Journal of Clinical Nutrition, 2024", url: "https://doi.org/10.1016/j.ajcnut.2024.05.009" };
const LEAD = { name: "Consumer Reports: lead in 23 protein powders and shakes, October 2025, updated January 2026", url: "https://www.consumerreports.org/lead/protein-powders-and-shakes-contain-high-levels-of-lead-a4206364640/" };
const LEAD_2 = { name: "Consumer Reports: five more powders with low lead, January 2026", url: "https://www.consumerreports.org/health/food-safety/these-five-protein-powders-had-low-lead-levels-a1151050701/" };
const FDA = { name: "FDA: lead in food and supplements", url: "https://www.fda.gov/food/environmental-contaminants-food/lead-food-foodwares-and-dietary-supplements" };

export const article: Article = {
  slug: "pea-soy-casein-or-whey",
  title: "Pea, soy, casein or whey: which protein powder is the best value?",
  description:
    "Protein powders by kind: what 10 grams of protein cost, how good the protein is, and whether it matters for muscle. Plus a word on collagen and on lead.",
  lead: (shop) => {
    const [pea, casein, whey] = (["pea", "casein", "whey"] as const).map((k) => listed(shop, (i) => powderKind(i) === k)[0]?.price!.per10 ?? 0);
    const cheapest = Math.min(pea, casein, whey);
    return `${cheapest === pea ? "Plain pea protein is the cheapest powder we track" : cheapest === casein ? "Casein is the cheapest powder right now" : "Whey is the cheapest powder right now"}: 10 grams of protein start at ${unitPrice(pea)} from pea, ${unitPrice(casein)} from casein and ${unitPrice(whey)} from whey. Whey has the slightly better protein and mixes more easily. For muscle, trials find little or no difference once you eat enough protein in the day.`;
  },
  published: "2026-12-30",
  updated: "2026-12-30",
  more: ["whey-isolate-or-concentrate", "good-price-for-protein-powder", "how-to-read-a-protein-label", "protein-after-training"],
  order: {
    title: "The cheapest of each kind",
    rule: "One powder for each kind of protein: the one with the lowest list price in its maker's own shop.",
    pick: (shop) => toOrder(shop, KINDS.length, (i) => KINDS.some((k) => k.kind === powderKind(i)), powderKind),
  },
  sources: [S.collagen, VEGAN, SOY, PLANT, NIGHT, COLLAGEN, LEAD, LEAD_2, FDA],
  Body: ({ shop }) => {
    const kinds = KINDS.map((k) => ({ ...k, items: listed(shop, (i) => powderKind(i) === k.kind) })).filter((k) => k.items.length);
    return (
      <>
        <h2>The price, by kind</h2>
        <p>
          From the list prices in the makers' own shops. The cheapest tub of each kind is usually a plain one without flavor, in a five pound bag.
        </p>
        <Rows
          caption="What 10 grams of protein cost, by kind of protein powder"
          head={["Kind", "Middle price"]}
          unit="Cheapest"
          rows={kinds
            .sort((a, b) => a.items[0].price!.per10 - b.items[0].price!.per10)
            .map((k) => ({
              name: k.name,
              note: (
                <>
                  {k.text}. Cheapest:{" "}
                  <Go href={`/food/${k.items[0].id}`}>{shortName(k.items[0])}</Go>
                </>
              ),
              cells: [k.items.length > 1 ? unitPrice(middle(k.items)) : "one product"],
              unit: unitPrice(k.items[0].price!.per10),
            }))}
        />
        <p>
          Soy isolate belongs on this list too, but no maker we track sells it in a shop of its own at the moment, so there is no list price to compare.{" "}
          <Go href="/food/now-sports-soy-protein-isolate-2lb">The one we know</Go> has 20 grams of protein in a 24 gram scoop.
        </p>

        <h2>The protein, by quality</h2>
        <p>
          Protein is made of amino acids, and nine of them have to come from food. The score used on US labels says how well a protein covers them: 1.00 is as good as it gets. It lowers the %DV
          on a label, never the grams.
        </p>
        <Rows
          caption="Protein quality scores used on US food labels"
          head={["Protein", "Score", "10 grams count as"]}
          rows={[
            { name: "Whey isolate", cells: ["1.00", "10 g"] },
            { name: "Milk protein, mostly casein", cells: ["1.00", "10 g"] },
            { name: "Soy isolate", cells: ["0.98", "9.8 g"] },
            { name: "Pea", cells: ["0.89", "8.9 g"] },
            { name: "Collagen", cells: ["0", "0 g"] },
          ]}
          note={
            <>
              PDCAAS values, as corrected in 2023 by <Src href={S.collagen.url}>Phillips in Frontiers in Nutrition</Src>.
            </>
          }
        />
        <p>
          So take a tenth off pea protein if you want to be strict. It stays the cheapest. And if you also eat bread, rice, eggs or milk during the day, those fill the gap: what one protein
          lacks, another has.
        </p>

        <h2>Does it matter for muscle?</h2>
        <p>
          Less than the front of the tub suggests. In <Src href={VEGAN.url}>a twelve-week trial</Src> 19 vegans and 19 omnivores, all young men new to training, ate 1.6 grams of protein per
          kilogram a day, the vegans with the help of soy powder and the others with whey. Their legs gained the same 1.2 kilograms of lean mass. <Src href={SOY.url}>Nine trials of soy against animal protein</Src> came to
          the same result.
        </p>
        <p>
          Not every review agrees to the last ounce. <Src href={PLANT.url}>One with 16 trials</Src> found no difference in total lean mass or strength, but a small advantage for animal protein in people
          under 50. If you eat plants only, aim for the upper half of <Go href="/calculator">your range</Go> and you are fine.
        </p>

        <h2>Casein before bed?</h2>
        <p>
          Casein thickens in the stomach and is digested slowly, which is why it is sold for the night. In <Src href={NIGHT.url}>a ten-week trial</Src> it made no difference whether people drank it in the
          evening or during the day, as long as the total was the same. Buy it because it is cheap or because you like it thick, like pudding.
        </p>

        <h2>Collagen is not one of them</h2>
        <p>
          Collagen powder may print 10 or 20 grams of protein on its label, but one of the nine amino acids is missing completely, so its score is zero. In <Src href={COLLAGEN.url}>a trial with older men</Src>{" "}
          whey and pea protein raised the building of muscle, collagen did not. It may have other uses. As protein for muscle it does not count, so we list no collagen powder.
        </p>

        <h2>Plant powders and lead</h2>
        <p>
          Plants take up lead from the soil, so plant powders contain more of it. In 2025 <Src href={LEAD.url}>Consumer Reports tested 23 powders and shakes</Src>: the plant-based ones had nine times as
          much on average as those from milk. With one serving none reached the 8.8 micrograms a day that <Src href={FDA.url}>the FDA uses as a benchmark for women of childbearing age</Src>, but the
          highest came close, and food adds to it.
        </p>
        <p>
          There is no legal limit for protein powder. Consumer Reports uses a far stricter line of 0.5 micrograms, and says itself that there is no reason to panic. It also found{" "}
          <Src href={LEAD_2.url}>plant powders with little lead</Src>. If you use one every day, look for a brand that publishes its tests, or take turns with whey, eggs and beans. If you are pregnant,
          ask your doctor first.
        </p>
      </>
    );
  },
};
