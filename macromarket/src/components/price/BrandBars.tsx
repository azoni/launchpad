import Link from "next/link";
import type { BrandLine } from "@/lib/catalog/bestBuys";
import type { Category } from "@/lib/catalog/categories";
import { unitPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface KindOfBars {
  kind: Category;
  /** how many products the aisle has */
  count: number;
  lines: BrandLine[];
}

/**
 * What 10 grams of protein cost from a few brands of each kind. All bars have one scale, so a shake
 * can be compared with a powder too. The best buy is green, the typical one an outline.
 */
export function BrandBars({ kinds, best, className }: { kinds: KindOfBars[]; best: Set<string>; className?: string }) {
  const most = Math.max(...kinds.flatMap((k) => k.lines.map((l) => l.per10)));
  return (
    <div className={cn("grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-6", className)}>
      {kinds.map(({ kind, count, lines }) => (
        <div key={kind.slug}>
          <h3 className="text-sub">{kind.short}</h3>
          <ul aria-label={`${kind.name}: price of 10 grams of protein`} className="mt-2">
            {lines.map(({ id, name, per10 }) => {
              const first = id != null && best.has(id);
              const row = (
                <>
                  <span className="flex items-baseline justify-between gap-3 leading-snug">
                    <span className={cn(first && "font-semibold", id ? "underline-offset-3 group-hover:underline" : "text-ink-soft")}>{name}</span>
                    <span className={cn("tabular-nums", first ? "font-bold" : !id && "text-ink-soft")}>{unitPrice(per10)}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn("mt-1 block h-2 rounded-r-[4px]", first ? "bg-green" : id ? "bg-edge/60" : "border border-l-0 border-edge")}
                    style={{ width: `${Math.round((per10 / most) * 1000) / 10}%` }}
                  />
                </>
              );
              return (
                <li key={id ?? "typical"}>
                  {id ? (
                    <Link href={`/food/${id}`} className="group block py-1.5">
                      {row}
                    </Link>
                  ) : (
                    <span className="block py-1.5">{row}</span>
                  )}
                </li>
              );
            })}
          </ul>
          <Link href={`/category/${kind.slug}`} className="link mt-1 inline-flex min-h-11 items-center">
            All {count} products
            <span className="sr-only">: {kind.name.toLowerCase()}</span>
          </Link>
        </div>
      ))}
    </div>
  );
}
