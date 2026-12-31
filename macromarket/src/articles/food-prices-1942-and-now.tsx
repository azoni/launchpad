import type { Shop } from "@/lib/catalog/shop";
import { dollars, monthName, unitPrice } from "@/lib/format";
import { BESIDES, FOOD_BY_ID, proteinIn } from "@/lib/market/foods";
import { DATA_SOURCES } from "@/lib/sources";
import { middleOf } from "./figures";
import { Go, Photo, Rows, Src } from "./parts";
import type { Article } from "./types";

const BULLETIN = {
  name: "Bureau of Labor Statistics: Retail Prices of Food, 1942 and 1943 (Bulletin 799)",
  url: "https://fraser.stlouisfed.org/title/retail-prices-food-3963/retail-prices-food-1942-1943-494943",
};
const INDEX = { name: "Bureau of Labor Statistics: consumer prices since 1913", url: "https://fred.stlouisfed.org/series/CPIAUCNS" };
const PAY = { name: "Bureau of Labor Statistics: hourly pay in factories since 1939", url: "https://fred.stlouisfed.org/series/CES3000000008" };
const DRESSED = { name: "National Chicken Council: history of the chicken industry", url: "https://www.nationalchickencouncil.org/about-the-industry/history/" };
const GROWTH = { name: "National Chicken Council: age, weight and feed of chickens since 1925", url: "https://www.nationalchickencouncil.org/statistic/us-broiler-performance/" };
const EATEN_THEN = { name: "USDA Economic Research Service: chicken since 1909", url: "https://www.ers.usda.gov/data-products/charts-of-note/78715" };
const EATEN_NOW = { name: "USDA Economic Research Service: meat per person in 2021", url: "https://www.ers.usda.gov/data-products/charts-of-note/105929" };
const HENS_THEN = { name: "United Egg Producers: egg farming in the 1930s", url: "https://unitedegg.com/about/evolution-of-u-s-egg-farming/" };
const HENS_NOW = { name: "USDA: Chickens and Eggs, December 21, 2026", url: "https://esmis.nal.usda.gov/publication/chickens-and-eggs" };
const BATH = { name: "Library of Congress: grocery store window in Bath, Maine, December 1940", url: "https://www.loc.gov/item/2017793004/" };
const BUTCHER = { name: "Library of Congress: butcher shop window in Norwich, Connecticut, November 1940", url: "https://www.loc.gov/item/2017748562/" };
const LAMP = { name: "Library of Congress: eggs in a grocery warehouse in Washington, D.C., July 1942", url: "https://www.loc.gov/item/2017825789/" };

/** The index of all consumer prices (1982 to 1984 = 100) in the times we look back to. */
const INDEX_THEN = { 1942: 16.3, "1940-11": 14, "1940-12": 14.1, "1942-07": 16.4 };

/** What a factory worker earned in an hour in 1942: the average of the twelve months, in cents. */
const PAY_1942 = 73.9;

/** Averages for all of 1942 in the large cities, in cents, from table 4 of the bulletin. */
const THEN: { food: string; name: string; per: string; cents: number; series?: string }[] = [
  { food: "eggs", name: "Eggs", per: "a dozen", cents: 48.4 },
  { food: "whole-chicken", name: "Whole chicken", per: "a pound", cents: 39.1 },
  { food: "milk-whole", name: "Milk", per: "a gallon", cents: 4 * 13.5 },
  { food: "pork-chops", name: "Pork chops", per: "a pound", cents: 41.4 },
  { food: "bacon", name: "Bacon", per: "a pound", cents: 39.4 },
  { food: "cheddar", name: "Cheese", per: "a pound", cents: 34.8 },
  { food: "dried-beans", name: "Dried beans", per: "a pound", cents: 9 },
  { food: "round-roast", name: "Round steak", per: "a pound", cents: 43.5, series: BESIDES.roundSteak },
  { food: "chuck-roast", name: "Chuck roast", per: "a pound", cents: 29.3 },
];

/** Old and new prices side by side: `then` in today's money, everything in cents. */
export function thenAndNow(shop: Shop) {
  const { series } = shop.market.bls;
  const newest = (id: string) => series[id]?.prices.findLast((p) => p != null) ?? 0;
  const index = newest(BESIDES.inflation);
  const pay = newest(BESIDES.pay) * 100;
  const rows = THEN.map(({ food: id, name, per, cents, series: own }) => {
    const food = FOOD_BY_ID[id];
    const then = (cents * index) / INDEX_THEN[1942];
    const now = newest(own ?? food.series!) * 100;
    const per10 = (price: number) => (price / proteinIn(food)) * 10;
    return {
      id, name, per, cents, then, now,
      percent: Math.round((now / then - 1) * 100),
      per10: { then: per10(then), now: per10(now) },
      minutes: { then: (cents / PAY_1942) * 60, now: (now / pay) * 60 },
    };
  });
  return { rows, pay, since: (time: keyof typeof INDEX_THEN) => index / INDEX_THEN[time], of: (id: string) => rows.find((r) => r.id === id)! };
}

/** "39", "4.5" */
const minutes = (n: number) => String(n < 10 ? Math.round(n * 2) / 2 : Math.round(n));

export const article: Article = {
  slug: "food-prices-1942-and-now",
  title: "What eggs, chicken and beef cost in 1942, in today's money",
  description: "US food prices of 1942 next to today's, from government records: eggs, chicken, steak, milk and beans after inflation, by their protein, and in minutes of work.",
  lead: (shop) => {
    const { of } = thenAndNow(shop);
    const eggs = of("eggs");
    return `In 1942 a dozen eggs cost ${unitPrice(eggs.cents)}. That is ${dollars(eggs.then)} in today's money, and now a dozen costs ${dollars(eggs.now)}. A pound of chicken cost almost as much as a pound of steak. Most protein has become much cheaper since then. Beef is the exception.`;
  },
  published: "2026-12-30",
  updated: "2026-12-30",
  packs: [{ kind: "eggs", color: "sky", label: "Eggs" }, { kind: "wholebird", color: "red", label: "Chicken" }, { kind: "steak", color: "red", label: "Steak" }],
  photo: "bath-maine-1940.jpg",
  more: ["protein-prices-ten-years", "protein-when-beef-is-expensive", "most-protein-for-a-dollar", "is-protein-powder-cheaper-than-eggs-or-chicken"],
  sources: [BULLETIN, INDEX, PAY, DATA_SOURCES.averages, DATA_SOURCES.nutrients, DRESSED, GROWTH, EATEN_THEN, EATEN_NOW, HENS_THEN, HENS_NOW, BATH, BUTCHER, LAMP],
  Body: ({ shop }) => {
    const { rows, pay, since, of } = thenAndNow(shop);
    const newest = monthName(shop.market.bls.latest);
    const [eggs, chicken, milk, steak, chuck] = ["eggs", "whole-chicken", "milk-whole", "round-roast", "chuck-roast"].map(of);
    const work = (name: string, r: typeof eggs) => (
      <li>
        <b>{name}</b> took {minutes(r.minutes.then)} minutes. Now it takes {minutes(r.minutes.now)}.
      </li>
    );
    return (
      <>
        <Photo
          src="bath-maine-1940.jpg"
          width={1600}
          height={1175}
          preload
          alt="Women in winter coats talk in front of a First National store. Signs in the window offer pork loins for 15 cents, face rump for 33 cents and lamb legs for 22 cents a pound."
        >
          Bath, Maine, in December 1940. The pork loin for 15¢ a pound would be {dollars(15 * since("1940-12"))} in today&#39;s money, and the beef rump for 33¢ would be {dollars(33 * since("1940-12"))}.
          Photo: Jack Delano, <Src href={BATH.url}>Library of Congress</Src>.
        </Photo>

        <h2>Then and now</h2>
        <p>
          These are the averages for 1942 in large US cities, from <Src href={BULLETIN.url}>a bulletin of the Bureau of Labor Statistics</Src>, next to the Bureau&#39;s newest ones, for {newest}. The
          column in the middle shows what the old price would be if it had risen like all consumer prices together. A dollar of 1942 is {dollars(100 * since(1942))} now.
        </p>
        <Rows
          caption={`Average US food prices in 1942, the same in today's money, and in ${newest}`}
          head={["Food", "1942", "In today's money", "Now"]}
          rows={[...rows]
            .sort((a, b) => a.percent - b.percent)
            .map((r) => ({ name: r.name, note: r.per, cells: [unitPrice(r.cents), dollars(r.then), <b key="now">{dollars(r.now)}</b>] }))}
          note="The food whose price fell the most comes first."
        />

        <h2>Chicken was the expensive one</h2>
        <p>
          Going by protein, nothing on this list cost more than chicken: {unitPrice(chicken.per10.then)} for 10 grams in today&#39;s money, against {unitPrice(steak.per10.then)} for round steak. Now it is{" "}
          {unitPrice(chicken.per10.now)} for chicken and {unitPrice(steak.per10.now)} for steak.
        </p>
        <Photo
          src="butcher-norwich-1940.jpg"
          width={1600}
          height={1093}
          alt="A butcher shop at night with prices painted on the window: turkeys from 18 cents a pound, native chickens and native fowl 19 cents a pound."
        >
          Norwich, Connecticut, before Thanksgiving in 1940. This butcher asks 19¢ a pound for chickens from the area, {dollars(19 * since("1940-11"))} in today&#39;s money. Photo: Jack Delano,{" "}
          <Src href={BUTCHER.url}>Library of Congress</Src>.
        </Photo>
        <p>
          There was also less to eat in the pound you paid for. Chickens were usually sold <Src href={DRESSED.url}>&quot;New York dressed&quot;</Src>, which meant that the feathers were off and the head,
          the feet and the insides were not.
        </p>
        <p>
          Since then the chicken has changed. In 1940 it took <Src href={GROWTH.url}>85 days to raise one of 2.9 pounds</Src>, and four pounds of feed for each of them. In 2025 it took 47.5 days for
          6.6 pounds, with 1.7 pounds of feed for each. Until the early 1940s there were <Src href={EATEN_THEN.url}>about 10 pounds of chicken a year</Src> for every American. In 2021 there were{" "}
          <Src href={EATEN_NOW.url}>68 pounds</Src>.
        </p>

        <h2>Eggs cost what protein bars cost now</h2>
        <Photo
          src="eggs-washington-1942.jpg"
          width={1600}
          height={1280}
          alt="A man with glasses and rolled up sleeves holds three eggs in front of a bright lamp. Beside him are a stack of egg trays and wooden egg crates."
        >
          Washington, D.C., in July 1942. In a grocery warehouse, eggs are held up to a lamp to look inside. A dozen cost 46¢ that month, {dollars(46.1 * since("1942-07"))} in today&#39;s money. Photo:
          Marjory Collins, <Src href={LAMP.url}>Library of Congress</Src>.
        </Photo>
        <p>
          Ten grams of protein from eggs cost {unitPrice(eggs.per10.then)} in today&#39;s money. That is close to what they cost in a typical protein bar now, {unitPrice(middleOf(shop, "protein-bars"))}. From
          eggs they have come down to {unitPrice(eggs.per10.now)}.
        </p>
        <p>
          Hens lay far more. In the 1930s it was <Src href={HENS_THEN.url}>about 150 eggs a year</Src>. In November 2026 the average hen laid <Src href={HENS_NOW.url}>24 in a single month</Src>.
        </p>

        <h2>What 10 grams of protein cost</h2>
        <Rows
          caption={`Price of 10 grams of protein in 1942 in today's money and in ${newest}, by food`}
          head={["Protein from", "1942, in today's money"]}
          unit="Now"
          rows={[...rows].sort((a, b) => b.per10.then - a.per10.then).map((r) => ({ name: r.name, cells: [unitPrice(r.per10.then)], unit: unitPrice(r.per10.now) }))}
          note="The most expensive protein of 1942 comes first."
        />
        <p>Dried beans were the cheapest protein on this list in 1942. They still are.</p>

        <h2>Beef went the other way</h2>
        <p>
          A pound of chuck roast costs {chuck.percent}% more than in 1942, and that is after inflation. Round steak costs {steak.percent}% more. A chicken is ready in seven weeks. A herd of cattle
          needs years to grow, and <Go href="/blog/protein-when-beef-is-expensive">at the moment there are few</Go>.
        </p>

        <h2>In minutes of work</h2>
        <p>
          In 1942 a factory worker earned <Src href={PAY.url}>{unitPrice(PAY_1942)} an hour</Src>. In {newest} it was {dollars(pay)}. Counted like this, even beef has become cheaper.
        </p>
        <ul>
          {work("A gallon of milk", milk)}
          {work("A dozen eggs", eggs)}
          {work("A pound of round steak", steak)}
          {work("A pound of chicken", chicken)}
        </ul>

        <h2>Before you quote these figures</h2>
        <p>
          1942 was a war year. In May the government <Src href={BULLETIN.url}>froze many food prices</Src> at the highest level they had reached in March. Butter, eggs and poultry were left out at first, and
          a dozen eggs went from 39¢ in April to 59¢ in December.
        </p>
        <p>
          The foods are not exactly the same either. The Bureau now prices boneless chops and boneless chuck roast, cheddar instead of just cheese, and all dried beans instead of navy beans. The
          milk is milk from the store, where a quart was 13.5¢. Brought to the door it was 15¢. For the protein in each food we use the USDA&#39;s figures of today.
        </p>
        <p>
          You may use both tables if you name MacroMarket. How prices moved lately is in <Go href="/blog/protein-prices-ten-years">the guide to the last ten years</Go> and in{" "}
          <Go href="/price-index">the price index</Go>.
        </p>
      </>
    );
  },
};
