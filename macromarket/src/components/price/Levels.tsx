import { CATEGORY } from "@/lib/catalog/categories";
import type { Priced } from "@/lib/catalog/prices";
import type { Shop } from "@/lib/catalog/shop";
import type { CategorySlug } from "@/lib/catalog/types";
import { shortName } from "@/lib/catalog/words";
import { levelText, type Level } from "@/lib/catalog/yardstick";
import { dollars, unitPrice } from "@/lib/format";
import { Strip, StripScale } from "./Strip";
import { Verdict } from "./Verdict";

/** Round steps for the scale under a strip of prices, so that five to seven of them fit. */
export function scaleOf(highest: number): { max: number; step: number } {
  const step = [10, 20, 25, 50, 100].find((s) => highest / s <= 7) ?? 100;
  return { max: Math.ceil((highest * 1.02) / step) * step, step };
}

/**
 * What a good price is for one kind of product: every list price as a dot, and below them the
 * limits in words, also as the price of a typical pack.
 */
export function Levels({ shop, slug, on }: { shop: Shop; slug: CategorySlug; on?: Priced }) {
  const y = shop.yardsticks[slug];
  if (!y) return null;
  const { pack } = CATEGORY[slug];
  const { max, step } = scaleOf(y.prices.at(-1)!);
  const priced = shop.items.filter((i) => i.category === slug && i.price?.kind === "maker");
  const gramsInPack = pack.servings * pack.protein;
  const packPrice = (per10: number) => dollars(Math.floor((per10 * gramsInPack) / 1000) * 100).replace(".00", "");
  const rows: { level: Level; per10: string; whole: string }[] = [
    { level: "great", per10: `up to ${unitPrice(y.great)}`, whole: `up to ${packPrice(y.great)}` },
    { level: "good", per10: `up to ${unitPrice(y.good)}`, whole: `up to ${packPrice(y.good)}` },
    { level: "usual", per10: `up to ${unitPrice(y.usual)}`, whole: `up to ${packPrice(y.usual)}` },
    { level: "high", per10: `more than ${unitPrice(y.usual)}`, whole: `more than ${packPrice(y.usual)}` },
  ];
  return (
    <div>
      <Strip
        max={max}
        marks={priced.map((i) => ({
          cents: i.price!.per10,
          tip: `${shortName(i)}: ${unitPrice(i.price!.per10)}`,
          href: `/food/${i.id}`,
          on: i.id === on?.id,
        }))}
        label={`${y.prices.length} list prices, from ${unitPrice(y.prices[0])} to ${unitPrice(y.prices.at(-1)!)} per 10 g of protein`}
      />
      <StripScale max={max} step={step} format={(c) => (c === 0 ? "0" : unitPrice(c))} />
      <table className="ptable mt-4">
        <caption className="sr-only">What counts as a good price for {CATEGORY[slug].name.toLowerCase()}</caption>
        <thead>
          <tr>
            <th scope="col">Verdict</th>
            <th scope="col">10 g of protein</th>
            <th scope="col">
              {pack.servings} {pack.word.split(" ")[0]} with {pack.protein} g each
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.level}>
              <th scope="row">
                <Verdict level={r.level} />
                <span className="mt-1 block text-[0.9rem] text-ink-soft max-sm:hidden">{levelText(r.level, y.club)}</span>
              </th>
              <td className="font-bold">{r.per10}</td>
              <td>{r.whole}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
