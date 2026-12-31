import Link from "next/link";
import { foodLine, middleOf } from "@/articles/figures";
import type { Shop } from "@/lib/catalog/shop";
import { unitPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const FOODS = ["dried-beans", "eggs", "chicken-breast", "ground-beef"];

/** What the same protein costs today from a handful of common sources. Stands beside the guides. */
export function PriceBoard({ shop, className }: { shop: Shop; className?: string }) {
  const rows = [
    ...FOODS.flatMap((id) => foodLine(shop, id) ?? []),
    { name: "Whey powder", href: "/category/whey-protein", per10: middleOf(shop, "whey-protein") },
    { name: "Protein bars", href: "/category/protein-bars", per10: middleOf(shop, "protein-bars") },
  ].sort((a, b) => a.per10 - b.per10);
  return (
    <aside aria-labelledby="board" className={cn("rounded-panel bg-black p-4 text-white", className)}>
      <h2 id="board" className="text-sub">
        10 grams of protein today
      </h2>
      <ul className="mt-3.5 grid gap-2">
        {rows.map((r) => (
          <li key={r.name}>
            <Link href={r.href} className="group flex min-h-11 items-stretch overflow-hidden rounded-tag bg-white text-black">
              <span className="flex flex-1 items-center px-3 py-2 leading-tight font-bold group-hover:underline">{r.name}</span>
              <span className="figure flex w-[4.6rem] shrink-0 items-center justify-center bg-price text-[1.6rem]">{unitPrice(r.per10)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[0.95rem] leading-snug">Groceries at the average US price, powder and bars at the middle of the list prices.</p>
      <Link href="/checker" className="mt-2 inline-flex min-h-11 items-center font-bold underline decoration-price decoration-[3px] underline-offset-4">
        Check a price you have seen
      </Link>
    </aside>
  );
}
