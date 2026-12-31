import Link from "next/link";
import { cn } from "@/lib/utils";

export interface StripMark {
  /** cents for 10 g of protein */
  cents: number;
  /** shown when the pointer is on the line */
  tip: string;
  href?: string;
  /** the one the page is about, drawn in orange */
  on?: boolean;
}

/**
 * A barcode of prices: one line per product, placed by what 10 grams of its protein cost. The
 * lines are for the eye and the pointer only; a screen reader hears the label, and every product
 * has its own row in the lists.
 */
export function Strip({ marks, max, label, className }: { marks: StripMark[]; max: number; label: string; className?: string }) {
  const place = (cents: number) => `${(Math.min(cents, max) / max) * 100}%`;
  return (
    <div className={cn("strip", className)}>
      <span className="sr-only">{label}</span>
      {marks.map((m, i) => {
        const props = {
          className: cn("strip-line", m.on && "strip-on", m.cents / max > 0.62 && "strip-left"),
          style: { left: place(m.cents) },
          "data-tip": m.tip,
        };
        return m.href ? (
          <Link key={i} href={m.href} tabIndex={-1} aria-hidden="true" prefetch={false} {...props} />
        ) : (
          <span key={i} aria-hidden="true" {...props} />
        );
      })}
    </div>
  );
}

/** The scale under one or more strips. */
export function StripScale({ max, step, className, format }: { max: number; step: number; className?: string; format: (cents: number) => string }) {
  const ticks = Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step);
  return (
    <div className={cn("relative h-7 text-[0.85rem] text-ink-soft", className)} aria-hidden="true">
      {ticks.map((t, i) => (
        <span
          key={t}
          className={cn("absolute top-1.5 tabular-nums", i % 2 && "max-sm:hidden", i === 0 ? "" : i === ticks.length - 1 ? "-translate-x-full" : "-translate-x-1/2")}
          style={{ left: `${(t / max) * 100}%` }}
        >
          {format(t)}
        </span>
      ))}
    </div>
  );
}
