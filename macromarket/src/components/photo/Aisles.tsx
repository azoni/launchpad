import Link from "next/link";
import { CATEGORIES } from "@/lib/catalog/categories";
import type { Shop } from "@/lib/catalog/shop";
import { unitPrice } from "@/lib/format";
import { AISLE_PHOTO } from "@/lib/photos";
import { cn } from "@/lib/utils";
import { Photo } from "./Photo";

/** The aisles, each with a photo and its lowest price. A list with small photos on a phone, tiles on a wide screen. */
export function Aisles({ shop, className, skip = [] }: { shop: Shop; className?: string; skip?: string[] }) {
  return (
    <ul className={cn("grid grid-cols-2 gap-x-3.5 gap-y-3.5 sm:grid-cols-4 sm:gap-x-5 sm:gap-y-6 lg:grid-cols-7", className)}>
      {CATEGORIES.filter((c) => !skip.includes(c.slug)).map((c) => {
        const best = shop.items.find((i) => i.category === c.slug && i.price)?.price;
        return (
          <li key={c.slug}>
            <Link href={`/category/${c.slug}`} className="group flex items-center gap-3 sm:block">
              <Photo photo={AISLE_PHOTO[c.slug]} sizes="(min-width: 64rem) 9.5rem, (min-width: 40rem) 22vw, 4rem" className="max-sm:aspect-square max-sm:w-16 max-sm:shrink-0" />
              <span className="block leading-tight sm:mt-2">
                <span className="block leading-snug font-semibold underline-offset-3 group-hover:underline">{c.short}</span>
                {best && <span className="text-[0.92rem] text-ink-soft">from {unitPrice(best.per10)}</span>}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
