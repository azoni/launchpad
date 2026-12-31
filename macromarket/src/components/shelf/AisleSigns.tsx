import Link from "next/link";
import { CATEGORIES } from "@/lib/catalog/categories";
import type { Shop } from "@/lib/catalog/shop";
import { unitPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

/** The categories as the signs that hang over supermarket aisles, each with its lowest price. */
export function AisleSigns({ shop, className, skip }: { shop: Shop; className?: string; skip?: string }) {
  return (
    <ul className={cn("grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4", className)}>
      {CATEGORIES.filter((c) => c.slug !== skip).map((c) => {
        const here = shop.items.filter((i) => i.category === c.slug);
        const best = here.find((i) => i.price)?.price;
        return (
          <li key={c.slug}>
            <Link href={`/category/${c.slug}`} className="sign group">
              <span className="flex flex-col">
                <span className="font-tag text-[1.65rem] leading-none font-[850]">{c.short}</span>
                <span className="mt-1.5 text-[0.95rem] text-steel-deep">{here.length} products</span>
              </span>
              {best && (
                <span className="self-stretch rounded-tag bg-price px-2.5 py-2 text-black group-hover:bg-white">
                  <span className="block text-[0.72rem] leading-tight font-bold">from</span>
                  <span className="figure text-[1.65rem]">{unitPrice(best.per10)}</span>
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
