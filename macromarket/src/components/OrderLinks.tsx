import { cn } from "@/lib/utils";
import { BuyButton, type ClickSource } from "./BuyButton";

/** Under a fresh food: where to order it. Amazon has something for every ZIP code, Whole Foods only near its stores. */
export function OrderLinks({
  id,
  name,
  amazon,
  wholeFoods,
  source,
  className,
}: {
  id: string;
  name: string;
  amazon: string;
  wholeFoods: string | null;
  source: ClickSource;
  className?: string;
}) {
  const look = "inline-flex min-h-11 items-center font-semibold whitespace-nowrap";
  return (
    <p className={cn("flex flex-wrap items-center gap-x-4 text-[0.95rem]", className)}>
      <BuyButton slug={id} asin={null} href={amazon} source={source} plain className={look}>
        <span className="sr-only">{name} on </span>Amazon
      </BuyButton>
      {wholeFoods && (
        <BuyButton slug={id} asin={null} href={wholeFoods} source={source} store="wholefoods" plain className={look}>
          <span className="sr-only">{name} at </span>Whole Foods
        </BuyButton>
      )}
    </p>
  );
}
