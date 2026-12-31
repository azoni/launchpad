import { LEVELS, type Level } from "@/lib/catalog/yardstick";
import { cn } from "@/lib/utils";

const LOOK: Record<Level, string> = {
  great: "bg-good text-white",
  good: "bg-good-soft text-good",
  usual: "bg-steel text-ink",
  high: "bg-high-soft text-high",
};

/** Two ticks, one tick, a level line, an arrow up: readable without colour. */
export function LevelIcon({ level, className }: { level: Level; className?: string }) {
  const d = {
    great: "M2 9l4 4 7-9M9 13l1 0 8-9",
    good: "M4 9l4 4 8-9",
    usual: "M3 7h14M3 12h14",
    high: "M10 17V4M4 9l6-6 6 6",
  }[level];
  return (
    <svg viewBox="0 0 20 18" className={cn("size-[1.05em] shrink-0", className)} aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** "Great price"; `short` leaves only "Great" to see on a phone, for the head of a table. */
export function Verdict({ level, className, short }: { level: Level; className?: string; short?: boolean }) {
  const [word, price] = LEVELS[level].split(" ");
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-tag px-2 py-0.5 text-[0.95rem] font-bold whitespace-nowrap",
        short && "max-md:gap-0 max-md:px-1.5 max-md:text-[0.88rem]",
        LOOK[level],
        className,
      )}
    >
      <LevelIcon level={level} className={short ? "max-md:hidden" : undefined} />
      <span>
        {word}
        <span className={short ? "max-md:sr-only" : undefined}> {price}</span>
      </span>
    </span>
  );
}
