import Link from "next/link";
import { Pack, type PackProps } from "@/components/pack/Pack";
import { PACK_TOP } from "@/components/pack/shapes";
import { Tag } from "./Tag";

export interface ShelfItem {
  href: string;
  pack: PackProps;
  name: string;
  /** cents for 10 g of protein */
  cents: number;
  price: string;
  priceNote: string;
}

/** Products in a row on a black rail, their tags in the rail. Scrolls sideways when it is long. */
export function Shelf({ items, label }: { items: ShelfItem[]; label: string }) {
  // the row is as high as its tallest package
  const top = Math.max(0, Math.min(...items.map((i) => PACK_TOP[i.pack.kind])) - 6);
  return (
    <ul className="shelf" aria-label={label} tabIndex={0}>
      {items.map((item) => (
        <li key={item.href} className="contents">
          <Link href={item.href} className="shelf-item">
            <span className="shelf-pack">
              <Pack {...item.pack} top={top} className="w-full max-w-[10.8rem]" />
            </span>
            <span className="shelf-rail">
              <Tag name={item.name} cents={item.cents} price={item.price} priceNote={item.priceNote} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
