import { LineChart } from "@/components/price/LineChart";
import { payAtMost, shortName } from "@/lib/catalog/words";
import { dayName, dollars, unitPrice, usDay } from "@/lib/format";
import { isPowder, listed, middleOf, powderKind, saleOf, toOrder, usual } from "./figures";
import { Go, Rows, Src } from "./parts";
import type { Article } from "./types";

const usda = (day: string) => `https://www.clal.it/upload/${day}-ams_1053.pdf`;

/** Dollars a pound at the dairy, in cents: the middle of the range in the USDA's weekly report. */
const REPORTS: [day: string, concentrate: number, isolate: number | null][] = [
  ["2026-05-29", 1300, null],
  ["2026-06-05", 1275, 1400],
  ["2026-06-12", 1300, 1400],
  ["2026-07-17", 1275, 1400],
  ["2026-08-14", 1250, 1445],
  ["2026-08-28", 1220, 1450],
  ["2026-09-11", 1190, 1440],
  ["2026-09-25", 1100, 1450],
  ["2026-10-09", 1025, 1450],
  ["2026-11-06", 900, 1400],
  ["2026-11-27", 800, 1350],
  ["2026-12-04", 740, 1200],
  ["2026-12-18", 625, 1200],
  ["2026-12-25", 600, 1200],
];

const WEEKS = Array.from({ length: 31 }, (_, i) => new Date(Date.UTC(2026, 4, 29 + 7 * i)).toISOString().slice(0, 10));
const line = (pick: 1 | 2) => WEEKS.map((w) => REPORTS.find(([day]) => day === w)?.[pick] ?? null);
const MONTHS = ["June", "July", "August", "September", "October", "November", "December"].map((text, i) => ({
  text,
  at: WEEKS.findIndex((w) => Number(w.slice(5, 7)) === i + 6),
}));

/** Costco's January sale of the same 5.5 lb tub of Optimum Nutrition whey. */
export const COSTCO = [
  { name: "January 2025", cents: 5499, note: "online", href: "https://slickdeals.net/f/18002616-costco-members-5-64-lbs-optimum-nutrition-gold-100-whey-protein-powder-55-free-shipping" },
  { name: "January 2026", cents: 4999, note: "coupon book", href: "https://slickdeals.net/f/18965932-costco-january-2026-coupon-book-12-22-25-to-1-19-26" },
  { name: "January 2027", cents: 6599, note: "in the warehouse", href: "https://slickdeals.net/f/20548413-optimum-nutrition-whey-5-5lbs-65-99-at-costco-67-99-online" },
];
export const COSTCO_GRAMS = 80 * 24;

const S = {
  usda: { name: "USDA Dairy Market News: dry whey, whey protein concentrate and isolate, newest weekly report", url: "https://www.ams.usda.gov/mnreports/ams_1053.pdf" },
  jacoby: { name: "Omni Calculator: whey prices since 2023, with figures of the dairy trader T.C. Jacoby, October 2026", url: "https://www.omnicalculator.com/insights/nutrition/whey-prices-have-quadrupled-since-2023" },
  newHope: { name: "New Hope Network: demand, shortage and price increases, May 2026", url: "https://newhope.com/brands/consumer-demand-drives-whey-protein-shortage-price-increases" },
  gallup: { name: "Gallup: use of GLP-1 medicines for weight loss, July 2026", url: "https://news.gallup.com/poll/712157/glp-usage-reaches-new-high.aspx" },
  vesper: { name: "Vesper: why US buyers cannot find whey concentrate, April 2026", url: "https://vespertool.com/blog/wpc80-in-2026-why-us-buyers-cant-find-product-at-any-price/" },
  advisory: { name: "Four US medical and nutrition societies: eating with GLP-1 medicines, 2025", url: "https://doi.org/10.1016/j.ajcnut.2025.04.023" },
  bellring: { name: "BellRing Brands (Premier Protein, Dymatize): call with investors, August 4, 2026", url: "https://www.webull.com/news/15385459541566464" },
  glanbia: { name: "Glanbia (Optimum Nutrition): statement on the third quarter, November 4, 2026", url: "https://www.londonstockexchange.com/en/news/article/GLB/third-quarter-2026-ims/72bf-f7-2d-63-8a-4d30b9" },
  rbc: { name: "RBC on whey costs and Glanbia, reported by Proactive Investors, December 3, 2026", url: "https://pluang.com/en/news-feed/rbc-menilai-penurunan-saham-glanbia-berlebihan" },
  fitter: { name: "ProteinFitter: price index of US brand shops, December 2026 (CC BY 4.0)", url: "https://proteinfitter.com/us/price-index/2026-12/" },
};

export const article: Article = {
  slug: "why-is-protein-powder-so-expensive",
  title: "Why is protein powder so expensive, and when will it get cheaper?",
  description:
    "Whey went from $2.50 a pound to $13 and back to about $6 at the dairy. Why the price on the tub has not followed, who expects it to, and what to buy until then.",
  lead: () =>
    "Whey ran short. The protein in most tubs cost makers about $2.50 a pound in 2023 and about $13 in June 2026. Since then it has fallen by half, but the shops have not followed. The few people in the trade who name a date for cheaper tubs say the second half of 2027.",
  published: "2026-12-30",
  updated: "2026-12-30",
  more: ["good-price-for-protein-powder", "is-protein-powder-cheaper-than-eggs-or-chicken", "whey-isolate-or-concentrate", "pea-soy-casein-or-whey"],
  order: {
    title: "The cheapest powders",
    rule: "The lowest list prices in the makers' own shops, one powder of each brand.",
    pick: (shop) => toOrder(shop, 5, isPowder),
  },
  sources: [
    S.usda,
    S.jacoby,
    S.vesper,
    S.newHope,
    S.gallup,
    S.advisory,
    S.bellring,
    S.glanbia,
    S.rbc,
    S.fitter,
    ...COSTCO.map((c) => ({ name: `Slickdeals: Costco's sale of ${c.name}`, url: c.href })),
  ],
  Body: ({ shop }) => {
    const casein = listed(shop, (i) => powderKind(i) === "casein")[0];
    const pea = listed(shop, (i) => powderKind(i) === "pea")[0];
    const sale = saleOf("whey-protein");
    const limit = payAtMost(shop.byId.get("optimum-nutrition-gold-standard-whey")!, shop);
    return (
      <>
        <h2>What makers pay for whey</h2>
        <p>
          Every week the USDA asks dairies and traders what whey sells for. Two kinds end up in protein powder: concentrate, which is 80% protein, and isolate, which is about 90%. The
          chart shows the middle of the price range the reports give for a pound.
        </p>
        <LineChart
          className="article-wide pt-2"
          steps={WEEKS.map((w) => `Week to ${dayName(w)}`)}
          years={MONTHS}
          series={[
            { name: "Isolate", values: line(2) },
            { name: "Concentrate", values: line(1) },
          ]}
          label="Wholesale price of a pound of whey protein from June to December 2026: concentrate fell from about $13 to about $6, isolate from about $14 to about $12"
        />
        <p className="text-[0.95rem] text-ink-soft">
          Weeks without a figure are bridged. From the USDA reports of{" "}
          {REPORTS.map(([day], i) => (
            <span key={day}>
              {i > 0 && (i === REPORTS.length - 1 ? " and " : ", ")}
              <Src href={usda(day)}>{dayName(day).replace(", 2026", "")}</Src>
            </span>
          ))}
          , 2026.
        </p>
        <p>
          Concentrate had been at <Src href={S.jacoby.url}>about $2.50 in the middle of 2023</Src>. At Christmas 2026 it sold <Src href={usda("2026-12-25")}>“mostly in the $5s or $6s”</Src>: about
          half the price of June, and still twice that of 2023. Isolate has lost less than a fifth. That matters when you choose between the two, and there is <Go href="/blog/whey-isolate-or-concentrate">a guide to that</Go>.
        </p>

        <h2>Why whey ran short</h2>
        <p>
          More people want protein. In a survey 70% of American adults said they try to eat it, up from 59% in 2022, and <Src href={S.newHope.url}>sales of whey products grew by 13.5% in 2025</Src>.
          One adult in nine now takes a GLP-1 medicine to lose weight; <Src href={S.gallup.url}>in 2024 it was one in thirty</Src>. People on these medicines eat less, and <Src href={S.advisory.url}>doctors advise them to keep up their protein</Src>.
        </p>
        <p>
          Supply cannot keep up. Whey is what is left when milk becomes cheese, so nobody makes more of it because powder sells well. What is missing are the plants that filter and dry it, and{" "}
          <Src href={S.vesper.url}>a new one takes two to four years</Src>.
        </p>

        <h2>Why your tub still costs as much</h2>
        <p>
          Every January Costco puts the same tub on sale: Optimum Nutrition Gold Standard, 80 servings with 24 grams of protein each. This winter it costs a third more than
          last.
        </p>
        <Rows
          caption="Costco's January sale price for the same tub of whey in three years"
          head={["Costco's January sale", "Price"]}
          unit="10 g of protein"
          rows={COSTCO.map((c) => ({
            name: <Src href={c.href}>{c.name}</Src>,
            note: c.note,
            cells: [dollars(c.cents)],
            unit: unitPrice((c.cents / COSTCO_GRAMS) * 10),
          }))}
        />
        <p>Three things keep the price up.</p>
        <ul>
          <li>
            Makers buy ahead. BellRing, the company behind Premier Protein and Dymatize, says it is <Src href={S.bellring.url}>usually covered for six months or so</Src>. The whey in this
            winter's tubs was bought in summer, at the top.
          </li>
          <li>
            Increases decided in summer only reach the shelf now. BellRing raised its Premier shakes by a double-digit percentage and its Dymatize powder for the third time, both between October and
            December 2026.
          </li>
          <li>
            People keep buying. Optimum Nutrition charged <Src href={S.glanbia.url}>26.1% more in the third quarter of 2026</Src> than a year before, and still sold 0.8% more.
          </li>
        </ul>
        <p>
          In the brands' own shops the middle price of a pound of whey was $22.37 on November 24 and <Src href={S.fitter.url}>$22.60 on December 30</Src>. No sign of a fall yet.
        </p>

        <h2>When will it get cheaper?</h2>
        <Rows
          caption="Who expects what from protein powder prices"
          head={["Who said it", "What they expect"]}
          rows={[
            {
              name: <Src href={S.rbc.url}>RBC, the bank</Src>,
              note: "December 2026",
              cells: ["Whey still costs makers more in the first half of 2027. After that there is room for price cuts, in the second half of 2027 and the first half of 2028."],
            },
            {
              name: <Src href={S.bellring.url}>BellRing Brands</Src>,
              note: "August 2026",
              cells: ["Whey stays expensive all through 2027, perhaps easing “a little bit” in the second half."],
            },
            {
              name: <Src href={S.newHope.url}>Scott Dicker, SPINS</Src>,
              note: "May 2026",
              cells: ["Cost increases take 12 to 18 months to reach the shelf. “It usually takes a long time, if ever, for retail shelf prices [to] come back down.”"],
            },
          ]}
        />
        <p>We would not wait for it. A good sale saves more than a fifth today: on an ordinary day Costco asks $84.99 for that tub.</p>

        <h2>What to do until then</h2>
        <ul>
          <li>
            Buy whey on sale at a warehouse club.{" "}
            {sale && sale.sale.until >= usDay() ? (
              <>
                {sale.store} asks {dollars(sale.sale.cents)} for {sale.brand} {sale.name}, until {dayName(sale.sale.until)}. That is {unitPrice(sale.per10)} for 10 grams of protein.
              </>
            ) : (
              <>No whey is on sale there today.</>
            )}{" "}
            All sales we know of are on <Go href="/deals">the deals page</Go>.
          </li>
          {casein && pea && (
            <li>
              Look at the plain powders. At list price 10 grams of protein cost {unitPrice(pea.price!.per10)} from {shortName(pea).split(",")[0]} and{" "}
              {unitPrice(casein.price!.per10)} from {shortName(casein).split(",")[0]}. The middle of all whey powders is {unitPrice(middleOf(shop, "whey-protein"))}.{" "}
              <Go href="/best/cheapest-protein-powder">The whole list</Go>.
            </li>
          )}
          <li>
            Let food do part of the work. Eggs cost {unitPrice(usual(shop, "eggs"))} for 10 grams of protein and chicken breast {unitPrice(usual(shop, "chicken-breast"))}.
          </li>
          <li>
            Read the weight before the price. <Go href="/blog/how-to-read-a-protein-label">Some tubs have become smaller</Go>.
          </li>
          {limit && (
            <li>
              Know your limit. For the 5 lb tub of Optimum Nutrition Gold Standard we would not pay more than {limit.text} right now.{" "}
              <Go href="/blog/good-price-for-protein-powder">How we get there</Go>.
            </li>
          )}
        </ul>
      </>
    );
  },
};
