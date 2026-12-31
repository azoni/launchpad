import { AmazonNote } from "@/components/AmazonNote";
import { BuyButton } from "@/components/BuyButton";
import { Checker } from "@/components/price/Checker";
import { amazonLink } from "@/lib/catalog/order";
import { checkData } from "@/lib/catalog/check";
import { CLUBS } from "@/lib/catalog/clubs";
import { payAtMost, shortName, packSize } from "@/lib/catalog/words";
import type { CategorySlug } from "@/lib/catalog/types";
import { dollars, grams, unitPrice, wholeDollars } from "@/lib/format";
import { listed, powderKind } from "./figures";
import { Go, Rows, Src } from "./parts";
import type { Article } from "./types";

const PACKS: { slug: CategorySlug; name: string; pack: string; grams: number }[] = [
  { slug: "whey-protein", name: "Whey", pack: "2 lb tub, 30 × 25 g", grams: 750 },
  { slug: "plant-protein", name: "Plant powder", pack: "2 lb tub, 20 × 21 g", grams: 420 },
  { slug: "protein-bars", name: "Protein bars", pack: "box of 12, 20 g each", grams: 240 },
  { slug: "rtd-shakes", name: "Shakes", pack: "case of 12, 30 g each", grams: 360 },
];

const TUBS = [
  "optimum-nutrition-gold-standard-whey",
  "optimum-nutrition-gold-standard-100-whey-double-rich-chocolate",
  "dymatize-iso-100-whey-isolate-5lb",
  "dymatize-elite-100-whey-rich-chocolate",
  "muscletech-nitro-tech-100-whey-gold-double-rich-chocolate",
  "nutricost-whey-protein-concentrate-5lb",
  "isopure-zero-carb-whey-3lb",
  "premier-protein-whey-powder-2lb",
  "body-fortress-super-advanced-whey",
  "orgain-organic-plant-protein",
];

/** What a pack may cost at a price for 10 g, to the nearest dollar. */
const packPrice = (grams: number, per10: number) => wholeDollars(Math.round((grams * per10) / 1000) * 100);

const JANUARY = "https://9to5toys.com/2026/01/08/buy-2-get-50-off-1-protein-from-quest-optimum-nutrition-alani-nu-and-more/";
const SEPTEMBER = "https://9to5toys.com/2026/09/24/score-40-off-optimum-nutrition-orgain-organic-premier-protein/";
const NOVEMBER = "https://proteinfitter.com/us/price-index/2026-11/";
const DECEMBER = "https://proteinfitter.com/us/price-index/2026-12/";

export const article: Article = {
  slug: "good-price-for-protein-powder",
  title: "What is a good price for protein powder?",
  description:
    "The price that makes a tub of whey a deal, an ordinary buy or too expensive, worked out per gram of protein. With limits for well-known tubs, bars and shakes.",
  lead: (shop) => {
    const y = shop.yardsticks["whey-protein"]!;
    return `For whey, ${unitPrice(y.great)} or less for 10 grams of protein is a deal, up to ${unitPrice(y.good)} is a good price, and above ${unitPrice(y.usual)} you pay more than most. For a 2 lb tub with 30 scoops of 25 grams that means about ${packPrice(750, y.great)} on sale and ${packPrice(750, y.good)} on an ordinary day.`;
  },
  published: "2026-12-30",
  updated: "2026-12-30",
  more: ["why-is-protein-powder-so-expensive", "how-to-read-a-protein-label", "whey-isolate-or-concentrate", "are-protein-bars-and-shakes-worth-it"],
  sources: [
    ...CLUBS.sources,
    { name: "9to5Toys: sale on Optimum Nutrition, January 8, 2026", url: JANUARY },
    { name: "9to5Toys: sale on Optimum Nutrition, September 24, 2026", url: SEPTEMBER },
    { name: "ProteinFitter: price index of US brand shops, November 2026 (CC BY 4.0)", url: NOVEMBER },
    { name: "ProteinFitter: the same for December 2026", url: DECEMBER },
  ],
  Body: ({ shop }) => {
    const tubs = TUBS.flatMap((id) => {
      const item = shop.byId.get(id);
      const limit = item && !item.gone ? payAtMost(item, shop) : null;
      return item && limit ? [{ item, limit }] : [];
    });
    const five = shop.items
      .filter((i) => packSize(i) === "5 lb" && (i.category === "whey-protein" || i.category === "plant-protein"))
      .sort((a, b) => a.total - b.total);
    const [least, most] = [five[0], five.at(-1)!];
    const cheapest = listed(shop, (i) => ["whey", "isolate"].includes(powderKind(i) ?? ""))[0];
    return (
      <>
        <h2>The limits, by kind</h2>
        <p>
          A deal is what Costco and Sam's Club ask on an ordinary day, or less. A good price is cheaper than three out of four makers ask in their own shops. The price of 10 grams stands
          below each amount.
        </p>
        <Rows
          caption="Up to which price protein powder, bars and shakes are a deal, a good price or expensive"
          head={["Pack", "Deal", "Good", "High above"]}
          rows={PACKS.flatMap((p) => {
            const y = shop.yardsticks[p.slug];
            if (!y) return [];
            return [
              {
                name: p.name,
                href: `/category/${p.slug}`,
                note: p.pack,
                cells: [y.great, y.good, y.usual].map((c) => (
                  <span key={c}>
                    <b>{packPrice(p.grams, c)}</b>
                    <span className="block text-[0.9rem] text-ink-soft">{unitPrice(c)}</span>
                  </span>
                )),
              },
            ];
          })}
          note="Your pack has another size? The checker below works it out."
        />

        <h2>Known tubs, and what to pay at most</h2>
        <p>
          The same rule for tubs you will meet. A price also has to be at least 10% below the maker's own list price before we call it a deal.
        </p>
        <AmazonNote />
        <Rows
          caption="The most to pay for well-known tubs of protein powder"
          head={["Tub", "Protein", "Pay at most"]}
          rows={tubs.map(({ item, limit }) => ({
            name: shortName(item),
            href: `/food/${item.id}`,
            note: (
              <>
                {packSize(item)}
                {amazonLink(item)?.exact && (
                  <BuyButton slug={item.id} asin={item.asin} href={amazonLink(item)!.url} source="guide" plain className="block w-fit py-1.5 font-bold text-ink">
                    Price on Amazon
                  </BuyButton>
                )}
              </>
            ),
            cells: [grams(item.total), <b key="p">{limit.text}</b>],
          }))}
        />

        <h2>Why “40% off” tells you little</h2>
        <p>
          The percentage is counted from a list price, and list prices move. In January 2026 a shopping site listed <Src href={JANUARY}>a 5 lb tub of Optimum Nutrition at $78 instead of $90</Src>. In
          September the same site had it <Src href={SEPTEMBER}>at $90 instead of $115</Src>. The discount had grown, and the sale price was January's full price.
        </p>
        <p>The price of 10 grams of protein cannot do that. It is the same sum every time, for every brand and every size.</p>

        <h2>Check the price in front of you</h2>
        <div className="article-wide pt-1">
          <Checker data={checkData(shop)} start={{ what: "whey-protein", price: "44.99", servings: "30", protein: "25" }} />
        </div>

        <h2>Compare the protein, not the tub</h2>
        <p>
          Two tubs that say 5 lb can be far apart. {shortName(least)} holds {grams(least.total)} of protein, {shortName(most)} {grams(most.total)}. The rest is flavor, sweetener, cocoa,
          thickener or fat. Two numbers on the back settle it: servings, times grams of protein.
        </p>

        <h2>When the sales come</h2>
        <ul>
          <li>
            <b>Costco and Sam's Club</b> change their offers about once a month. The big whey sale came around New Year in each of the last three winters.
          </li>
          <li>
            <b>Black Friday.</b> In the brands' own shops the middle price of whey <Src href={NOVEMBER}>dropped by 6% that week</Src>. A month later{" "}
            <Src href={DECEMBER}>it was higher than before</Src>.
          </li>
          <li>
            <b>Any day, with a list.</b> <Go href="/deals">The deals page</Go> has the price that makes a deal for every brand we track, and the club sales that run today.
          </li>
        </ul>
        {cheapest && (
          <p>
            For comparison, the cheapest whey at list price is <Go href={`/food/${cheapest.id}`}>{shortName(cheapest)}</Go>: {dollars(cheapest.price!.cents)}, or {unitPrice(cheapest.price!.per10)} for
            10 grams.
          </p>
        )}
      </>
    );
  },
};
