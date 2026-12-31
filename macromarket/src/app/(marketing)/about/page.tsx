import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { Verdict } from "@/components/price/Verdict";
import { Crumbs } from "@/components/site/Crumbs";
import { Sources } from "@/components/site/Sources";
import { CLUBS } from "@/lib/catalog/clubs";
import type { Priced } from "@/lib/catalog/prices";
import { anchors, getShop } from "@/lib/catalog/shop";
import { priceText, shortName } from "@/lib/catalog/words";
import { dayName, dollars, grams, monthName, unitPrice } from "@/lib/format";
import { NUTRITION_SOURCES as S } from "@/lib/nutrition";
import { pageMeta, publisher } from "@/lib/seo";
import { absolute, SITE } from "@/lib/site";
import { DATA_SOURCES } from "@/lib/sources";

export const revalidate = 3600;

export const metadata = pageMeta({
  title: "How we work out the price of protein",
  description:
    "Price divided by the grams of protein in the pack, times ten. Where every price and every gram comes from, when we call a price good, and what the number leaves out.",
  path: "/about",
  card: "page/about",
});

export default async function AboutPage() {
  const shop = await getShop();
  const { breast, eggs } = anchors(shop);
  const whole = shop.byId.get("whole-chicken")!;
  const powder = shop.items.find((i) => i.category === "whey-protein" && i.price?.kind === "maker")!;
  const { bls, ads, lists } = shop.market;
  const stores = Math.max(...Object.values(ads.items).map((i) => i.now?.stores ?? 0));
  const until = Object.values(ads.items).map((i) => i.to).sort().at(-1)!;
  const checked = Object.values(lists.prices).map((p) => p.checked).sort().at(-1)!;

  const examples: [Priced, string][] = [
    [eggs, "12 eggs with 6.3 g each, without the shell"],
    [breast, "a pound, raw"],
    [whole, "a pound as bought, 32% of it bone"],
    [powder, `${powder.servings} servings with ${powder.protein} g each`],
  ];

  const prices: { what: string; from: string; age: string }[] = [
    {
      what: "Groceries, the usual price",
      from: "The Bureau of Labor Statistics writes down prices in stores all over the country every month and publishes the average. We take it for the whole US.",
      age: `Newest month: ${monthName(bls.latest)}`,
    },
    {
      what: "Groceries, supermarket ads",
      from: `The USDA reads the weekly ads of the supermarket chains, for some foods in up to ${stores.toLocaleString("en-US")} stores, and publishes the average advertised price.`,
      age: `Newest ads: until ${dayName(until)}`,
    },
    {
      what: "Powder, bars, shakes, jerky, snacks",
      from: "The list price in the maker's own web shop, for a single order without a subscription, a code or shipping. Stores often ask less.",
      age: `Last checked: ${dayName(checked)}`,
    },
    {
      what: "Costco and Sam's Club",
      from: "Their printed savings books and shelf prices, as published by CostcoDrops and Costco Insider. We type them in by hand. You need to be a member.",
      age: `Last checked: ${dayName(CLUBS.checked)}`,
    },
    {
      what: "Amazon",
      from: "Amazon lets a site show its prices only through its own data service, and only while they are fresh. So we tell you which price would be a deal, or what stores charge, and link to the page where Amazon shows its own.",
      age: "Shown on Amazon",
    },
  ];

  return (
    <div className="wrap">
      <Crumbs trail={[{ name: "How we work out prices", path: "/about" }]} />
      <h1 className="mt-2 text-title">How we work out prices</h1>
      <p className="prose-width mt-4 text-[1.15rem]">
        We divide the price by the grams of protein in the pack and multiply by ten. That makes a dozen eggs, a pound of chicken and a tub of powder comparable. This page shows where
        the prices and the grams come from, and what the number leaves out.
      </p>

      <div className="stack mt-12">
        <section aria-labelledby="sum">
          <h2 id="sum" className="text-head">
            The sum, four times
          </h2>
          <table className="ptable mt-5">
            <caption className="sr-only">Four examples of the price of 10 grams of protein</caption>
            <thead>
              <tr>
                <th scope="col">Food</th>
                <th scope="col">Price</th>
                <th scope="col">Protein in it</th>
                <th scope="col" className="ptable-unit">
                  10 g of protein
                </th>
              </tr>
            </thead>
            <tbody>
              {examples.map(([item, what]) => (
                <tr key={item.id}>
                  <th scope="row">
                    <Link href={`/food/${item.id}`} className="link font-bold">
                      {shortName(item)}
                    </Link>
                  </th>
                  <td>
                    {dollars(item.price!.cents)}
                    <span className="block text-[0.9rem] text-ink-soft max-sm:hidden">{priceText(item.price!, item).replace(/^\$[\d.,]+,? /, "")}</span>
                  </td>
                  <td>
                    {grams(item.total)}
                    <span className="block text-[0.9rem] text-ink-soft max-sm:hidden">{what}</span>
                  </td>
                  <td className="ptable-unit">
                    <span className="figure text-[1.3rem] sm:text-[1.45rem]">{unitPrice(item.price!.per10)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section aria-labelledby="prices">
          <h2 id="prices" className="text-head">
            Where the prices come from
          </h2>
          <p className="prose-width mt-3">Each price on this site says which of these it is and how old it is. They are never mixed in one number.</p>
          <dl className="mt-5 border-t border-line">
            {prices.map((p) => (
              <div key={p.what} className="grid gap-x-10 gap-y-1 border-b border-line py-4 lg:grid-cols-[1fr_2fr_1fr]">
                <dt className="font-bold">{p.what}</dt>
                <dd>{p.from}</dd>
                <dd className="text-ink-soft">{p.age}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="grams" className="grid gap-6 lg:grid-cols-[1fr_1.6fr] lg:gap-14">
          <h2 id="grams" className="text-head">
            Where the grams come from
          </h2>
          <div className="grid gap-3">
            <p>
              For plain food we use USDA FoodData Central, raw and as sold. Bone and shell are taken off: a third of a drumstick is bone, and nobody eats it. Fat, skin and gristle stay
              in, because people differ in what they leave on the plate.
            </p>
            <p>
              For packaged products we use the nutrition label. Makers change recipes and shrink packs, so the label in your hand is right when ours is not. If you find such a case,{" "}
              <a href="https://azoni.ai/contact" className="link">
                tell us
              </a>
              .
            </p>
          </div>
        </section>

        <section aria-labelledby="good">
          <h2 id="good" className="text-head">
            When we call a price good
          </h2>
          <table className="ptable mt-5">
            <caption className="sr-only">The four verdicts and what they mean</caption>
            <thead>
              <tr>
                <th scope="col">Verdict</th>
                <th scope="col">Powder, bars, shakes, snacks</th>
                <th scope="col">Groceries</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ["great", "No more than Costco or Sam's Club ask for the same protein on an ordinary day. Where they do not sell it: among the cheapest tenth", "About what stores ask in their weekly ads, or less"],
                  ["good", "Three out of four makers ask more in their own shops", "At least 12 percent under the US average"],
                  ["usual", "Up to the point where seven out of ten list prices are lower", "Within 12 percent of the US average"],
                  ["high", "Everything above that", "More than 12 percent over the US average"],
                ] as const
              ).map(([level, packaged, food]) => (
                <tr key={level}>
                  <th scope="row">
                    <Verdict level={level} />
                  </th>
                  <td>{packaged}</td>
                  <td>{food}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="prose-width mt-4">
            "39% cheaper than a typical protein bar" compares the same amount of protein. The typical bar is the middle one of all whose maker's price we know: half of them cost less, half
            cost more. The{" "}
            <Link href="/checker" className="link">
              price checker
            </Link>{" "}
            judges any price you type in.
          </p>
        </section>

        <section aria-labelledby="not" className="grid gap-6 lg:grid-cols-[1fr_1.6fr] lg:gap-14">
          <h2 id="not" className="text-head">
            What the number leaves out
          </h2>
          <ul className="grid gap-4">
            <li className="border-t border-line pt-3">
              <b>How good the protein is.</b> The grams on a label count all protein alike. Only the percentage of the Daily Value beside them is corrected for quality. Collagen shows the
              difference: many grams, and a score of zero, because it lacks one of the building blocks the body cannot make.
            </li>
            <li className="border-t border-line pt-3">
              <b>What else is in the food.</b> Beans bring fiber, salmon brings omega-3 fats, some bars bring a lot of sugar. The calories that come with 10 grams of protein stand in
              every table, so you can see at least that.
            </li>
            <li className="border-t border-line pt-3">
              <b>Shipping, sales tax and club membership.</b> They depend on where you live and how much you buy.
            </li>
            <li className="border-t border-line pt-3">
              <b>Taste and time.</b> A shake is ready at once, dried beans are not. That is what the price difference pays for.
            </li>
          </ul>
        </section>

        <section aria-labelledby="who" className="grid gap-6 lg:grid-cols-[1fr_1.6fr] lg:gap-14">
          <h2 id="who" className="text-head">
            Who runs this, and who pays
          </h2>
          <div className="grid gap-3">
            <p>
              MacroMarket is built and run by{" "}
              <a href="https://azoni.ai" className="link">
                azoni.ai
              </a>
              . It earns a commission when somebody buys on Amazon through a link here;{" "}
              <Link href="/disclosure" className="link">
                how that works
              </Link>{" "}
              has its own page. No maker pays to be listed or to stand higher. The order of every list comes from the prices, whether we have a link for a product or not.
            </p>
            <p>
              The prices are free to use. The{" "}
              <Link href="/price-index" className="link">
                price index
              </Link>{" "}
              has them as files.
            </p>
          </div>
        </section>

        <Sources items={[...Object.values(DATA_SOURCES), ...CLUBS.sources, S.label, S.collagen]} title="Sources" />
      </div>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: "How MacroMarket works out the price of protein",
          url: absolute("/about"),
          description: SITE.description,
          publisher,
        }}
      />
    </div>
  );
}
