"use client";

import { useId, useState } from "react";
import { trackEvent } from "@/lib/analytics/posthog";
import { judge, type Level } from "@/lib/catalog/yardstick";
import { unitPrice } from "@/lib/format";
import { Rolling } from "./Rolling";
import { Verdict } from "./Verdict";

/**
 * On a product page: type the price from the store or from Amazon, and see what the protein costs.
 * The label figures are known here, so one number is enough.
 */
export function PriceYouSee({
  slug,
  grams,
  limits,
  breast,
}: {
  slug: string;
  /** protein in the whole pack */
  grams: number;
  /** limits for a verdict, in cents for 10 g of protein */
  limits: { great: number; good: number; usual: number } | null;
  /** chicken breast at the US average, for 10 g of protein */
  breast: number;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const typed = Number(text.replace(",", ".").replace(/[^0-9.]/g, ""));
  const per10 = Number.isFinite(typed) && typed > 0 ? ((typed * 100) / grams) * 10 : null;
  const level: Level | null = per10 && limits ? judge(per10, limits) : null;
  const times = per10 ? per10 / breast : 0;

  return (
    <div className="mt-3 rounded-tag bg-white p-3 text-black sm:p-4">
      <label htmlFor={id} className="font-bold">
        What price do you see?
      </label>
      <div className="mt-1.5 grid grid-cols-[minmax(0,1fr)_auto] items-stretch gap-3">
        <span className="relative">
          <span aria-hidden="true" className="absolute inset-y-0 left-3.5 grid place-items-center text-2xl font-bold">
            $
          </span>
          <input
            id={id}
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.00"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onBlur={() => per10 && trackEvent("price_typed", { slug })}
            className="field h-full pl-9 text-2xl font-bold placeholder:text-lg placeholder:font-normal placeholder:text-ink-soft"
          />
        </span>
        <span className="grid min-w-28 content-center rounded-tag bg-price px-3 py-1.5">
          <span className="figure text-[2.1rem]">{per10 ? <Rolling cents={per10} /> : <span aria-hidden="true">?</span>}</span>
          <span className="text-[0.8rem] leading-tight font-semibold">per 10 g of protein</span>
        </span>
      </div>
      <output aria-live="polite" className={per10 ? "mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5" : undefined}>
        {per10 && (
          <>
            <span className="sr-only">{unitPrice(per10)} for 10 grams of protein.</span>
            {level && <Verdict level={level} />}
            <span className="leading-snug">
              {times < 0.95 ? "Less than chicken breast costs" : times <= 1.05 ? "About the price of chicken breast" : `${times.toFixed(1)} times the price of chicken breast`}
            </span>
          </>
        )}
      </output>
    </div>
  );
}
