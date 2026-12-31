import { historyOf } from "@/lib/catalog/history";
import type { Priced } from "@/lib/catalog/prices";
import type { Shop } from "@/lib/catalog/shop";
import { dollars, monthName } from "@/lib/format";
import { priceBack } from "@/lib/market/bls";
import { LineChart } from "./LineChart";

const change = (now: number, then: number) => {
  const percent = Math.round((now / then - 1) * 100);
  return percent === 0 ? "the same as" : `${Math.abs(percent)}% ${percent > 0 ? "more than" : "less than"}`;
};

/** Ten years of the official average price of one food, with the ads of this week beside it. */
export function FoodHistory({ item, shop }: { item: Priced; shop: Shop }) {
  const food = (item.price ?? item.ad)?.food;
  const series = food?.series ? shop.market.bls.series[food.series] : undefined;
  if (!food || !series) return null;
  const history = historyOf(shop.market.bls, [{ id: food.id }], { per10: false });
  const now = priceBack(series, 0);
  const year = priceBack(series, 12);
  const first = history.lines[0].values.findIndex((v) => v != null);
  const oldest = history.lines[0].values[first]!;
  return (
    <section aria-labelledby="history" className="grid gap-8 lg:grid-cols-[1fr_1.7fr] lg:gap-14">
      <div>
        <h2 id="history" className="text-head">
          Ten years of prices
        </h2>
        <p className="mt-3">
          The US average for {food.unit} was {dollars(now.price! * 100)} in {monthName(now.month)}
          {year.price ? `, ${change(now.price!, year.price)} a year before` : ""} and {change(now.price! * 100, oldest)} in {history.steps[first]} (
          {dollars(oldest)}).
        </p>
        <p className="mt-3 text-[0.95rem] text-ink-soft">Collected in stores every month by the Bureau of Labor Statistics, series {food.series}.</p>
      </div>
      <LineChart
        steps={history.steps}
        years={history.years}
        series={history.lines}
        label={`${food.name}: average US price for ${food.unit}, from ${dollars(oldest)} in ${history.steps[first]} to ${dollars(now.price! * 100)} in ${monthName(now.month)}`}
      />
    </section>
  );
}
