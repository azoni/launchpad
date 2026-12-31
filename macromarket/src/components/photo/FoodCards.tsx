import Link from "next/link";
import type { ReactNode } from "react";
import type { ClickSource } from "@/components/BuyButton";
import { OrderLinks } from "@/components/OrderLinks";
import { unbroken, unitPrice } from "@/lib/format";
import type { Photo as Food } from "@/lib/photos";
import { cn } from "@/lib/utils";
import { Photo } from "./Photo";

export interface FoodCard {
  id: string;
  photo: Food;
  name: string;
  /** cents for 10 g of protein */
  cents: number;
  /** what the food itself costs and where that price is from */
  note: string;
  /** where to order it, with our partner tag */
  amazon: string | null;
  wholeFoods: string | null;
}

/**
 * Foods as photos with the price of their protein, cheapest first. The price stands right under
 * the photo, so prices line up in a row however long the names are. `children` takes the place of
 * the first two cards on a wide screen. With `source`, the kind of page they stand on, each has its
 * links to Amazon and Whole Foods; an AmazonNote has to stand beside them.
 */
export function FoodCards({ cards, label, source, children, className }: { cards: FoodCard[]; label: string; source?: ClickSource; children?: ReactNode; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-x-3.5 gap-y-7 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-9", className)}>
      {children && <div className="col-span-full lg:col-span-2 lg:pr-8">{children}</div>}
      <ul aria-label={label} className="contents">
        {cards.map((c, i) => (
          <li key={c.id} className="flex flex-col">
            <Link href={`/food/${c.id}`} className="group block">
              <Photo photo={c.photo} sizes="(min-width: 64rem) 17rem, (min-width: 40rem) 30vw, 46vw" first={i < 2} />
              <span className="mt-2 block leading-tight">
                <span className="figure text-[1.5rem] text-green">{unitPrice(c.cents)}</span>
                <span className="text-[0.92rem] text-ink-soft"> for 10 g protein</span>
              </span>
              <span className="mt-0.5 block leading-snug font-semibold underline-offset-3 group-hover:underline">{unbroken(c.name)}</span>
              <span className="mt-0.5 block text-[0.92rem] leading-snug text-ink-soft">{unbroken(c.note)}</span>
            </Link>
            {source && c.amazon && <OrderLinks id={c.id} name={c.name} amazon={c.amazon} wholeFoods={c.wholeFoods} source={source} className="mt-auto pt-0.5" />}
          </li>
        ))}
      </ul>
    </div>
  );
}
