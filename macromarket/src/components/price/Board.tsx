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
    <aside aria-labelledby="board" className={cn("panel sm:p-5!", className)}>
      <h2 id="board" className="text-[1.05rem] leading-snug tracking-normal">
        10 grams of protein today
      </h2>
      <ul className="mt-2">
        {rows.map((r) => (
          <li key={r.name} className="border-b border-line">
            <Link href={r.href} className="group flex min-h-11 items-center justify-between gap-3">
              <span className="py-1.5 leading-tight underline-offset-3 group-hover:underline">{r.name}</span>
              <span className="figure text-[1.15rem] text-green">{unitPrice(r.per10)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[0.9rem] leading-snug text-ink-soft">Groceries at the average US price, powder and bars at the middle of the list prices.</p>
      <Link href="/checker" className="link mt-1 inline-flex min-h-11 items-center">
        Check a price you have seen
      </Link>
    </aside>
  );
}
