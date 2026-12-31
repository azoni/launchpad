import Link from "next/link";
import type { ReactNode } from "react";
import { BuyButton, type ClickSource } from "@/components/BuyButton";
import type { DealLine } from "@/lib/catalog/deals";
import { packSize, shortName } from "@/lib/catalog/words";
import { grams, unbroken, wholeDollars } from "@/lib/format";

/** Products with the price at which they are a deal on Amazon, and the way there to see what it asks today. */
export function DealTable({ lines, caption, head, source }: { lines: DealLine[]; caption: string; head: ReactNode; source: ClickSource }) {
  return (
    <table className="ptable">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          <th scope="col">{head}</th>
          <th scope="col" className="ptable-unit">
            Buy it at
          </th>
          <th scope="col" className="max-sm:hidden">
            <span className="sr-only">Amazon</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {lines.map(({ item, url, deal }) => (
          <tr key={item.id}>
            <th scope="row">
              <Link href={`/food/${item.id}`} className="link font-bold">
                {unbroken(shortName(item))}
              </Link>
              <span className="block text-[0.92rem] text-ink-soft">
                {unbroken(packSize(item) ? `${packSize(item)}, ` : "")}
                {grams(item.total)} of protein
              </span>
              <BuyButton slug={item.id} asin={item.asin} href={url} source={source} className="mt-2 px-4 text-[0.95rem] sm:hidden">
                Today's price
              </BuyButton>
            </th>
            <td className="ptable-unit">
              <span className="figure text-[1.45rem]">{wholeDollars(deal)}</span>
              <span className="block text-[0.85rem] leading-tight text-ink-soft">or less</span>
            </td>
            <td className="w-0 max-sm:hidden">
              <BuyButton slug={item.id} asin={item.asin} href={url} source={source} className="min-h-10.5 px-3 text-[0.92rem] whitespace-nowrap">
                Today's price
              </BuyButton>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
