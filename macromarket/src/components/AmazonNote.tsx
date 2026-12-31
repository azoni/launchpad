import { cn } from "@/lib/utils";

/** Stands beside every group of links to Amazon, where a reader meets them and not only at the foot of the page. */
export const AmazonNote = ({ className, fresh = false }: { className?: string; fresh?: boolean }) => (
  <p className={cn("text-[0.95rem] text-ink-soft", className)}>
    {fresh && "Fresh food: what you can order depends on your ZIP code. "}
    Links to Amazon{fresh && " and Whole Foods"} are affiliate links: we may earn a commission, at no cost to you. It changes no price and no ranking.
  </p>
);
