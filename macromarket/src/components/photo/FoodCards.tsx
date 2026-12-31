import Link from "next/link";
import type { ReactNode } from "react";
import { unitPrice } from "@/lib/format";
import type { Photo as Food } from "@/lib/photos";
import { cn } from "@/lib/utils";
import { Photo } from "./Photo";

export interface FoodCard {
  href: string;
  photo: Food;
  name: string;
  /** cents for 10 g of protein */
  cents: number;
  /** what the food itself costs and where that price is from */
  note: string;
}

/**
 * Foods as photos with the price of their protein, cheapest first. The price stands right under
 * the photo, so prices line up in a row however long the names are. `children` takes the place of
 * the first two cards on a wide screen.
 */
export function FoodCards({ cards, label, children, className }: { cards: FoodCard[]; label: string; children?: ReactNode; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-x-3.5 gap-y-7 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-9", className)}>
      {children && <div className="col-span-full lg:col-span-2 lg:pr-8">{children}</div>}
      <ul aria-label={label} className="contents">
        {cards.map((c, i) => (
          <li key={c.href}>
            <Link href={c.href} className="group block">
              <Photo photo={c.photo} sizes="(min-width: 64rem) 17rem, (min-width: 40rem) 30vw, 46vw" first={i < 2} />
              <span className="mt-2 block leading-tight">
                <span className="figure text-[1.5rem] text-green">{unitPrice(c.cents)}</span>
                <span className="text-[0.92rem] text-ink-soft"> for 10 g protein</span>
              </span>
              <span className="mt-0.5 block leading-snug font-semibold underline-offset-3 group-hover:underline">{c.name}</span>
              <span className="mt-0.5 block text-[0.92rem] leading-snug text-ink-soft">{c.note}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
