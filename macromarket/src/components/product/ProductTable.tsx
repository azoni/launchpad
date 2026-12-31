import Link from "next/link";
import { BuyButton, type ClickSource } from "@/components/BuyButton";
import { Verdict } from "@/components/price/Verdict";
import { affiliateSearchUrl, affiliateUrl } from "@/lib/amazon/asin";
import type { Row } from "@/lib/catalog/rows";
import { unbroken, unitPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Its own page on Amazon, or a search for its name. */
const orderOf = (r: Row) =>
  r.asin ? { href: affiliateUrl(r.asin), text: "Price on Amazon" } : r.find ? { href: affiliateSearchUrl(r.find), text: "Find on Amazon" } : null;

/**
 * Products as rows of a table, cheapest protein first. On a phone it keeps the two columns that
 * matter, the product and the price of its protein; the rest moves under the name, the way to
 * Amazon too.
 */
export function ProductTable({
  rows,
  caption,
  source,
  numbered = false,
  className,
}: {
  rows: Row[];
  caption: string;
  /** the kind of page it stands on, for counting clicks */
  source: ClickSource;
  numbered?: boolean;
  className?: string;
}) {
  const judged = rows.some((r) => r.level);
  const sold = rows.some(orderOf);
  return (
    <table className={cn("ptable", className)}>
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Product</th>
          <th scope="col" className="w-26 max-md:hidden">
            Protein
          </th>
          <th scope="col" className="w-26 max-lg:hidden">
            {"Calories with 10\u00a0g"}
          </th>
          <th scope="col" className="w-36 max-md:hidden xl:w-47">
            Price
          </th>
          {judged && (
            <th scope="col" className="w-34 max-md:hidden">
              For its kind
            </th>
          )}
          <th scope="col" className="ptable-unit">
            10 g of protein
          </th>
          {sold && (
            <th scope="col" className="max-lg:hidden">
              <span className="sr-only">Amazon</span>
            </th>
          )}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => {
          const order = orderOf(r);
          return (
            <tr key={r.id}>
              <th scope="row">
                <Link href={`/food/${r.id}`} className="group flex items-center gap-3 sm:gap-4">
                  {numbered && <span className="w-6 shrink-0 text-right text-ink-soft tabular-nums sm:w-8">{i + 1}</span>}
                  <span>
                    <span className="leading-snug font-semibold underline-offset-3 group-hover:text-green group-hover:underline">{unbroken(r.name)}</span>
                    <span className="block text-[0.9rem] leading-snug font-normal text-ink-soft">
                      {r.size && <span>{unbroken(r.size)}</span>}
                      <span className="md:hidden">
                        {r.size && ", "}
                        {r.priceText ?? `${r.proteinText} of protein per serving`}
                      </span>
                      {r.soldAt && (
                        <span>
                          {r.size ? ", " : ""}sold at {r.soldAt}
                        </span>
                      )}
                    </span>
                  </span>
                </Link>
                {order && (
                  <BuyButton
                    slug={r.id}
                    asin={r.asin}
                    href={order.href}
                    source={source}
                    plain
                    className={cn("relative z-1 -mb-1.5 inline-flex min-h-11 items-center font-semibold lg:hidden", numbered && "ml-9 sm:ml-12")}
                  >
                    {order.text}
                  </BuyButton>
                )}
              </th>
              <td className="max-md:hidden">
                {r.proteinText}
                <span className="block text-[0.85rem] text-ink-soft">{r.serving}</span>
              </td>
              <td className="max-lg:hidden">{r.kcal ?? "not published"}</td>
              <td className="max-md:hidden">
                {r.price ? (
                  <>
                    {r.price}
                    <span className="block text-[0.85rem] text-ink-soft">{r.priceNote}</span>
                  </>
                ) : (
                  <span className="text-ink-soft">no list price</span>
                )}
              </td>
              {judged && <td className="max-md:hidden">{r.level && <Verdict level={r.level} />}</td>}
              <td className={cn("ptable-unit", r.per10 == null && "text-ink-soft")}>
                {r.per10 != null ? (
                  <span className="figure text-[1.3rem] sm:text-[1.45rem]">{unitPrice(r.per10)}</span>
                ) : r.most ? (
                  <span className="text-[0.9rem] leading-tight">
                    {r.most.deal ? "deal at" : "good at"} <b className="block text-[1.05rem] text-ink">{r.most.text}</b>
                  </span>
                ) : (
                  <span className="text-[0.9rem]">none yet</span>
                )}
              </td>
              {sold && (
                <td className="w-0 max-lg:hidden">
                  {order && (
                    <BuyButton slug={r.id} asin={r.asin} href={order.href} source={source} quiet className="min-h-10.5 px-3 text-[0.92rem] whitespace-nowrap">
                      {order.text}
                    </BuyButton>
                  )}
                </td>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
