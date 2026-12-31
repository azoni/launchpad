import type { ReactNode } from "react";
import { unitPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * A shelf tag: the name on top, the unit price in the orange block, the price of the package
 * beside it. The orange block always holds a price per 10 grams of protein.
 */
export function Tag({
  name,
  cents,
  price,
  priceNote,
  className,
}: {
  name: string;
  /** cents for 10 g of protein */
  cents: number;
  price: ReactNode;
  priceNote: string;
  className?: string;
}) {
  return (
    <span className={cn("tag", className)}>
      <span className="tag-name">{name}</span>
      <span className="tag-unit">
        <span className="tag-figure">{unitPrice(cents)}</span>
        <span className="tag-note">per 10 g of protein</span>
      </span>
      <span className="tag-pack">
        <span className="tag-figure">{price}</span>
        <span className="tag-note">{priceNote}</span>
      </span>
    </span>
  );
}
