import Link from "next/link";
import { BuyButton } from "@/components/BuyButton";
import { PackImage, Photo } from "@/components/photo/Photo";
import type { BestBuy } from "@/lib/catalog/bestBuys";
import { CATEGORY } from "@/lib/catalog/categories";
import { packSize, shortName } from "@/lib/catalog/words";
import { dollars, unbroken, unitPrice } from "@/lib/format";
import { AISLE_PHOTO, packPhoto } from "@/lib/photos";
import { cn } from "@/lib/utils";

/**
 * The cheapest protein of each kind, as one finds it on a shelf: the package or, where we have no
 * photo of it, what is inside. Right under it stands how good the price is, then the price itself
 * and the way to Amazon. An AmazonNote and a PackCredit have to stand beside them.
 */
export function BestBuys({ buys, className }: { buys: BestBuy[]; className?: string }) {
  return (
    <ul aria-label="The most protein for the money, one of each kind" className={cn("grid grid-cols-2 gap-x-3.5 gap-y-9 sm:gap-x-5 md:grid-cols-4 lg:gap-x-6", className)}>
      {buys.map(({ item, url, cheaper }) => {
        const pack = packPhoto(item.id);
        const maker = item.price!.maker!;
        const size = maker.pack ?? packSize(item);
        // a lead of one or two percent is no news: then the price speaks for itself
        const [figure, text] = cheaper < 3 ? [unitPrice(item.price!.per10), "for 10 g of protein"] : [`${cheaper}%`, `cheaper than a typical ${CATEGORY[item.category].typical}`];
        return (
          <li key={item.id} className="flex flex-col items-start">
            <Link href={`/food/${item.id}`} className="group block w-full">
              {pack ? (
                <span className="relative block aspect-4/3 rounded-box bg-wash">
                  <PackImage src={pack} name={shortName(item)} first className="absolute inset-0 h-full w-full object-contain p-3 mix-blend-multiply" />
                </span>
              ) : (
                <Photo photo={AISLE_PHOTO[item.category]} sizes="(min-width: 64rem) 17rem, (min-width: 48rem) 23vw, 46vw" first />
              )}
              <span className="mt-2.5 block leading-snug">
                <span className="figure text-[1.9rem] text-green sm:text-[2.2rem]">{figure}</span> {text}
              </span>
              <span className="mt-2 block leading-snug font-semibold underline-offset-3 group-hover:underline">{unbroken(shortName(item))}</span>
              <span className="mt-0.5 block text-[0.92rem] leading-snug text-ink-soft">
                {size && `${unbroken(size)}, `}
                <span className="whitespace-nowrap">{dollars(maker.cents)}</span> <span className="whitespace-nowrap">at the maker</span>
              </span>
            </Link>
            <div className="mt-auto pt-3">
              <BuyButton slug={item.id} asin={item.asin} href={url} source="home" className="px-4 text-[0.95rem]">
                Price on Amazon
              </BuyButton>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
