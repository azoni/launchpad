"use client";

import { trackEvent } from "@/lib/analytics/posthog";
import { cn } from "@/lib/utils";

/** Where on the site a click came from. */
export type ClickSource = "detail" | "category" | "compare" | "collection" | "deals" | "week" | "products" | "guide" | "coach" | "home" | "checker";

/**
 * A link to Amazon with our partner tag. It never states a price: Amazon does, on the other side.
 */
export function BuyButton({
  slug,
  asin,
  href,
  source,
  store = "amazon",
  children,
  className,
  plain = false,
  quiet = false,
}: {
  slug: string;
  asin: string | null;
  href: string;
  source: ClickSource;
  /** Whole Foods has a store of its own on Amazon */
  store?: "amazon" | "wholefoods";
  children: React.ReactNode;
  className?: string;
  /** a link in a table instead of a button */
  plain?: boolean;
  /** an outlined button, for long tables */
  quiet?: boolean;
}) {
  function count() {
    try {
      trackEvent("affiliate_click", { slug, asin, source, store });
      const body = JSON.stringify({ slug, asin, source, store });
      if (!navigator.sendBeacon?.("/api/click", new Blob([body], { type: "application/json" }))) {
        fetch("/api/click", { method: "POST", body, keepalive: true }).catch(() => {});
      }
    } catch {
      /* counting must never stand in the way of the click */
    }
  }
  return (
    <a href={href} target="_blank" rel="sponsored nofollow noopener" onClick={count} className={cn(plain ? "link" : quiet ? "btn btn-plain text-green" : "btn btn-solid", className)}>
      {children}
    </a>
  );
}
