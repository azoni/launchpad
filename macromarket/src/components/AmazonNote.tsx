import { cn } from "@/lib/utils";

/** Stands beside every group of links to Amazon, where a reader meets them and not only at the foot of the page. */
export const AmazonNote = ({ className }: { className?: string }) => (
  <p className={cn("text-[0.95rem] text-ink-soft", className)}>
    Links to Amazon are affiliate links: we may earn a commission, at no cost to you. It changes no price and no ranking.
  </p>
);
