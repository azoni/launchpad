import Link from "next/link";
import { Pack } from "@/components/pack/Pack";
import { Verdict } from "@/components/price/Verdict";
import type { Row } from "@/lib/catalog/rows";
import { unitPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Products as rows of a table, cheapest protein first. On a phone it keeps the two columns that
 * matter, the product and the price of its protein; the rest moves under the name.
 */
export function ProductTable({
  rows,
  caption,
  numbered = false,
  className,
}: {
  rows: Row[];
  caption: string;
  numbered?: boolean;
  className?: string;
}) {
  const judged = rows.some((r) => r.level);
  return (
    <table className={cn("ptable", className)}>
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Product</th>
          <th scope="col" className="max-md:hidden">
            Protein
          </th>
          <th scope="col" className="max-lg:hidden">
            {"Calories with 10\u00a0g"}
          </th>
          <th scope="col" className="max-md:hidden">
            Price
          </th>
          <th scope="col" className="ptable-unit">
            10 g of protein
          </th>
          {judged && (
            <th scope="col" className="max-md:hidden">
              <span className="sr-only">Verdict</span>
            </th>
          )}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={r.id}>
            <th scope="row">
              <Link href={`/food/${r.id}`} className="group flex items-center gap-3 max-[22.4rem]:gap-2 sm:gap-4">
                {numbered && <span className="figure w-7 shrink-0 text-right text-[1.5rem] sm:w-9 sm:text-[1.9rem]">{i + 1}</span>}
                <Pack {...r.pack} className="w-11 shrink-0 max-[22.4rem]:w-10 sm:w-13" />
                <span>
                  <span className="leading-snug font-bold underline-offset-4 group-hover:underline group-hover:decoration-price group-hover:decoration-4">{r.name}</span>
                  <span className="block text-[0.9rem] leading-snug font-normal text-ink-soft">
                    {r.size && <span>{r.size}</span>}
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
            <td className={cn("ptable-unit", r.per10 == null && "ptable-none")}>
              {r.per10 != null ? (
                <span className="figure text-[1.6rem] sm:text-[1.9rem]">{unitPrice(r.per10)}</span>
              ) : r.most ? (
                <span className="text-[0.9rem] leading-tight">
                  {r.most.deal ? "deal at" : "good at"} <b className="block text-[1.05rem]">{r.most.text}</b>
                </span>
              ) : (
                <span className="text-[0.9rem] text-ink-soft">none yet</span>
              )}
            </td>
            {judged && <td className="max-md:hidden">{r.level && <Verdict level={r.level} />}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
