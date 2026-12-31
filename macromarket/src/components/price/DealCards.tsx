import Link from "next/link";
import { BuyButton, type ClickSource } from "@/components/BuyButton";
import { PackImage } from "@/components/photo/Photo";
import type { DealLine } from "@/lib/catalog/deals";
import { packSize, shortName } from "@/lib/catalog/words";
import { grams, wholeDollars } from "@/lib/format";
import { packPhoto } from "@/lib/photos";
import { cn } from "@/lib/utils";

/** A few products as one finds them in a shop: the package, what to pay for it, and the way to Amazon. */
export function DealCards({ lines, source, className }: { lines: DealLine[]; source: ClickSource; className?: string }) {
  return (
    <ul className={cn("grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {lines.map(({ item, url, deal }) => {
        const pack = packPhoto(item.id);
        return (
          <li key={item.id} className="flex gap-4">
            {pack && <PackImage src={pack} name={shortName(item)} className="h-39 w-27 shrink-0 object-contain object-top" />}
            <div className="min-w-0 flex-1">
              <Link href={`/food/${item.id}`} className="leading-snug font-semibold underline-offset-3 hover:text-green hover:underline">
                {shortName(item)}
              </Link>
              <p className="mt-0.5 text-[0.92rem] leading-snug text-ink-soft">
                {packSize(item) ? `${packSize(item)}, ` : ""}
                {grams(item.total)} of protein
              </p>
              <p className="mt-1.5 leading-tight">
                <span className="figure text-[1.6rem] text-green">{wholeDollars(deal)}</span> or less
              </p>
              <BuyButton slug={item.id} asin={item.asin} href={url} source={source} className="mt-2.5 px-4 text-[0.95rem]">
                Today's price
              </BuyButton>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
