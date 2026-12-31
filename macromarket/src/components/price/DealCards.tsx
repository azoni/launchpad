import Link from "next/link";
import type { ReactNode } from "react";
import { BuyButton, type ClickSource } from "@/components/BuyButton";
import { PackImage } from "@/components/photo/Photo";
import type { DealLine } from "@/lib/catalog/deals";
import { packSize, shortName } from "@/lib/catalog/words";
import { grams, unbroken, wholeDollars } from "@/lib/format";
import { packPhoto } from "@/lib/photos";
import { cn } from "@/lib/utils";

/**
 * Products as one finds them on a shelf: the package, what to pay for it, and the way to Amazon.
 * The price stands right under the photo and the buttons line up at the foot of a row. `children`
 * takes the place of the first two cards on a wide screen.
 */
export function DealCards({ lines, label, source, children, className }: { lines: DealLine[]; label: string; source: ClickSource; children?: ReactNode; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-x-3.5 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-10", className)}>
      {children && <div className="col-span-full lg:col-span-2 lg:pr-8">{children}</div>}
      <ul aria-label={label} className="contents">
        {lines.map(({ item, url, deal }, i) => {
          const pack = packPhoto(item.id);
          return (
            <li key={item.id} className="flex flex-col items-start">
              <Link href={`/food/${item.id}`} className="group block w-full">
                {pack && (
                  <span className="relative block aspect-4/3 rounded-box bg-wash">
                    <PackImage src={pack} name={shortName(item)} first={i < 2} className="absolute inset-0 h-full w-full object-contain p-3 mix-blend-multiply" />
                  </span>
                )}
                <span className="mt-2 block leading-tight">
                  <span className="figure text-[1.5rem] text-green">{wholeDollars(deal)}</span>
                  <span className="text-[0.92rem] text-ink-soft"> or less</span>
                </span>
                <span className="mt-0.5 block leading-snug font-semibold underline-offset-3 group-hover:underline">{unbroken(shortName(item))}</span>
                <span className="mt-0.5 block text-[0.92rem] leading-snug text-ink-soft">
                  {unbroken(packSize(item) ? `${packSize(item)}, ` : "")}
                  {grams(item.total)} of protein
                </span>
              </Link>
              <div className="mt-auto pt-2.5">
                <BuyButton slug={item.id} asin={item.asin} href={url} source={source} className="px-4 text-[0.95rem]">
                  Today's price
                </BuyButton>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
