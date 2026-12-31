import { LineChart } from "@/components/price/LineChart";
import { historyOf } from "@/lib/catalog/history";
import { weekOf } from "@/lib/catalog/shop";
import { dollars, grams, monthName, unitPrice } from "@/lib/format";
import { priceBack } from "@/lib/market/bls";
import { FOOD_BY_ID, proteinIn } from "@/lib/market/foods";
import { DATA_SOURCES } from "@/lib/sources";
import { costs, foodLine, foodLines, listOf, usual } from "./figures";
import { thenAndNow } from "./food-prices-1942-and-now";
import { Go, Rows, Src } from "./parts";
import type { Article } from "./types";

const BEEF = FOOD_BY_ID["ground-beef"];
const POUND = proteinIn(BEEF);
const CUTS = ["round-roast", "ground-beef", "ground-beef-lean", "chuck-roast", "sirloin-steak"];

const JANUARY = { name: "USDA: cattle inventory of January 1, 2026", url: "https://esmis.nal.usda.gov/sites/default/release-files/795748/catl0126.txt" };
const JULY = { name: "USDA: cattle inventory of July 1, 2026", url: "https://esmis.nal.usda.gov/sites/default/release-files/795988/catl0726.txt" };
const CYCLE = { name: "USDA Economic Research Service: cattle and beef, sector at a glance", url: "https://www.ers.usda.gov/topics/animal-products/cattle-beef/sector-at-a-glance" };

/** How much of a food holds so many grams of protein, the way you buy it. */
function toBuy(id: string, protein: number): string {
  const units = protein / proteinIn(FOOD_BY_ID[id]);
  if (id === "eggs") return `${Math.round(units * 12)} eggs`;
  if (id.startsWith("milk")) return `${Math.round(units * 32) / 2} cups`.replace(".5", "½");
  const ounces = Math.round(units * 16);
  const pounds = Math.floor(ounces / 16);
  const rest = ounces % 16;
  const text = [pounds && `${pounds} lb`, rest && `${rest} oz`].filter(Boolean).join(" ");
  return id === "dried-beans" ? `${text}, dry` : text;
}

export const article: Article = {
  slug: "protein-when-beef-is-expensive",
  title: "What is a cheaper protein than beef?",
  description:
    "The protein in a pound of ground beef, bought as chicken, pork, eggs, milk or beans: how much you need, what it costs, and why beef will stay expensive.",
  lead: (shop) => {
    const cost = (id: string) => costs(POUND, usual(shop, id));
    return `Nearly every other plain food in the store. A pound of ground beef costs ${cost("ground-beef")} on average and has ${grams(POUND)} of protein. The same protein costs ${cost("pork-chops")} from boneless pork chops, ${cost("chicken-breast")} from chicken breast, ${cost("eggs")} from eggs and ${cost("dried-beans")} from dried beans.`;
  },
  published: "2026-12-30",
  updated: "2026-12-30",
  packs: [{ kind: "mince", color: "red", label: "Ground beef" }, { kind: "beans", color: "green", label: "Beans" }],
  more: ["most-protein-for-a-dollar", "protein-prices-ten-years", "100-grams-of-protein-a-day", "is-protein-powder-cheaper-than-eggs-or-chicken"],
  sources: [JANUARY, JULY, CYCLE, DATA_SOURCES.averages, DATA_SOURCES.ads, DATA_SOURCES.nutrients],
  Body: ({ shop }) => {
    const { bls } = shop.market;
    const beef = usual(shop, "ground-beef");
    const cheaper = foodLines(shop, { average: true }).filter((l) => l.per10 < beef && FOOD_BY_ID[l.id].aisle !== "beef" && l.id !== "milk-whole");
    const series = bls.series[BEEF.series!];
    const now = priceBack(series, 0);
    const history = historyOf(bls, [{ id: "ground-beef" }], { per10: false });
    const start = history.lines[0].values.findIndex((v) => v != null);
    const first = history.lines[0].values[start]!;
    const cuts = CUTS.flatMap((id) => foodLine(shop, id) ?? []).sort((a, b) => a.per10 - b.per10);
    const beans = foodLine(shop, "dried-beans")!;
    const half = { protein: POUND / 2 + proteinIn(FOOD_BY_ID["dried-beans"]) / 2, cents: ((beef * POUND) / 10 + (beans.per10 * proteinIn(FOOD_BY_ID["dried-beans"])) / 10) / 2 };
    return (
      <>
        <h2>The protein of one pound of ground beef</h2>
        <p>
          Every line holds the same {grams(POUND)}. The amounts are what you put in the cart, with bone and shell. Prices are US averages for {monthName(bls.latest)}.
        </p>
        <Rows
          caption="Foods with the same protein as a pound of ground beef, with amount and price"
          head={["Instead of a pound", "You save"]}
          unit="It costs"
          rows={cheaper.map((l) => ({
            name: l.name,
            href: l.href,
            note: toBuy(l.id, POUND),
            cells: [`${Math.round((1 - l.per10 / beef) * 100)}%`],
            unit: costs(POUND, l.per10),
          }))}
        />

        <h2>Half beef, half beans</h2>
        <p>
          You don't have to give it up. Cook chili, tacos or a pasta sauce with half a pound of ground beef and half a pound of dried beans, which is about three cups once they are cooked. That
          has {grams(half.protein)} of protein, more than the full pound of beef, and costs {dollars(half.cents)} instead of {costs(POUND, beef)}.
        </p>

        <h2>If it has to be beef</h2>
        <p>The cuts are closer together than their prices per pound suggest, because lean meat has more protein.</p>
        <Rows
          caption="Beef cuts by the price of their protein"
          head={["Cut", weekOf(shop).running ? "This week's ads" : "The last ads"]}
          unit="10 g of protein"
          rows={cuts.map((l) => {
            const ad = foodLine(shop, l.id, true);
            return { name: l.name, href: l.href, note: l.price, cells: [ad ? ad.price : "not advertised"], unit: unitPrice(l.per10) };
          })}
          note="The orange column uses the average price in stores."
        />

        <h2>Why beef costs so much</h2>
        <LineChart
          className="article-wide pt-1"
          steps={history.steps}
          years={history.years}
          series={history.lines}
          label={`Average US price of a pound of ground beef, from ${dollars(first)} in ${history.steps[start]} to ${dollars(now.price! * 100)} in ${monthName(now.month)}`}
        />
        <p>
          In {history.steps[start]} a pound of ground beef cost {dollars(first)}. In {monthName(now.month)} it was {dollars(now.price! * 100)}. There are fewer cattle: the USDA counted{" "}
          <Src href={JANUARY.url}>86.2 million on January 1, 2026</Src>, after a peak of <Src href={CYCLE.url}>94.7 million in 2019</Src>.
        </p>
        <p>
          Such a herd grows and shrinks in <Src href={CYCLE.url}>cycles of 8 to 12 years</Src>. The first sign of a turn is there: on July 1, 2026 ranchers were keeping{" "}
          <Src href={JULY.url}>3% more heifers for breeding</Src> than a year before. But a heifer that is kept for breeding is not sold for meat, and her calves need time to grow. Nobody should
          plan on cheap beef for next year. Measured over a lifetime beef is the odd one out as well: chuck roast costs{" "}
          <Go href="/blog/food-prices-1942-and-now">{thenAndNow(shop).of("chuck-roast").percent}% more than in 1942</Go> after inflation, while eggs and chicken cost a fraction.
        </p>

        <h2>What to look for this week</h2>
        <p>
          {cheapestWeek(shop)}All advertised prices are on <Go href="/this-week">the page for this week</Go>, and the ten years behind them in <Go href="/price-index">the price index</Go>.
        </p>
      </>
    );
  },
};

function cheapestWeek(shop: Parameters<typeof foodLines>[0]) {
  const week = foodLines(shop, { week: true }).slice(0, 4);
  if (!week.length) return "";
  return `The cheapest protein in ${weekOf(shop).running ? "the supermarket ads right now" : "the last supermarket ads"}: ${listOf(week.map((l) => `${l.said} at ${l.price}`))}. `;
}
