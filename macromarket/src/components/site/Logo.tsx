import { cn } from "@/lib/utils";

/** The name, and nothing beside it. */
export function Logo({ className }: { className?: string }) {
  return <span className={cn("text-[1.4rem] leading-none font-bold tracking-[-0.035em] text-green", className)}>MacroMarket</span>;
}
