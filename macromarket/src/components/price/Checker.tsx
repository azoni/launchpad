"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";
import type { CheckData } from "@/lib/catalog/check";
import { judge, judgeFood, levelText, type Level } from "@/lib/catalog/yardstick";
import { dollars, unitPrice } from "@/lib/format";
import { trackEvent } from "@/lib/analytics/posthog";
import { Rolling } from "./Rolling";
import { Verdict } from "./Verdict";

const number = (text: string) => {
  const n = Number(text.replace(",", ".").replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

interface Result {
  per10: number;
  level: Level;
  lines: string[];
}

export interface CheckStart {
  what: string;
  price?: string;
  servings?: string;
  protein?: string;
}

/** Type a price, get a verdict. Everything is worked out in the browser. */
export function Checker({ data, start, shareable = false }: { data: CheckData; start: CheckStart; shareable?: boolean }) {
  const id = useId();
  const kindOf = (what: string) => data.kinds.find((k) => k.slug === what);
  const first = kindOf(start.what);
  const [what, setWhat] = useState(start.what);
  const [price, setPrice] = useState(start.price ?? "");
  const [servings, setServings] = useState(start.servings ?? String(first?.pack.servings ?? ""));
  const [protein, setProtein] = useState(start.protein ?? String(first?.pack.protein ?? ""));
  const [copied, setCopied] = useState(false);

  // a shared link carries its numbers in the address
  useEffect(() => {
    if (!shareable) return;
    const q = new URLSearchParams(window.location.search);
    const asked = q.get("what");
    if (!asked || !(data.kinds.some((k) => k.slug === asked) || data.foods.some((f) => f.id === asked))) return;
    const pack = data.kinds.find((k) => k.slug === asked)?.pack;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    setWhat(asked);
    setPrice(q.get("price") ?? "");
    setServings(q.get("servings") ?? String(pack?.servings ?? ""));
    setProtein(q.get("protein") ?? String(pack?.protein ?? ""));
  }, [shareable, data]);

  const kind = kindOf(what);
  const food = data.foods.find((f) => f.id === what);

  const result = useMemo<Result | null>(() => {
    const cents = number(price) * 100;
    if (!cents) return null;
    if (food) {
      const per10 = (cents / food.protein) * 10;
      const lines = [];
      if (food.average) lines.push(`The US average is ${dollars(food.average)} ${food.unit}.`);
      if (food.ad) lines.push(food.over ? `In the last supermarket ads it was ${dollars(food.ad)} on average.` : `Stores that advertise it this week ask ${dollars(food.ad)} on average.`);
      return { per10, level: judgeFood(cents, food.average, food.ad), lines };
    }
    const grams = number(servings) * number(protein);
    if (!kind || !grams) return null;
    const per10 = (cents / grams) * 10;
    const cheaper = kind.prices.filter((p) => p < per10).length;
    const count = kind.prices.length;
    return {
      per10,
      level: judge(per10, kind),
      lines: [
        cheaper === 0
          ? `Cheaper than all ${count} list prices we track for this kind of product.`
          : `${cheaper} of the ${count} list prices we track for this kind of product are lower.`,
        `The same ${Math.round(grams)} g of protein costs ${
          kind.club ? `${dollars((kind.club.per10 * grams) / 10)} from ${kind.club.name} on an ordinary day, and ` : ""
        }${dollars((data.breast * grams) / 10)} from chicken breast at the US average.`,
      ],
    };
  }, [price, servings, protein, kind, food, data.breast]);

  function pick(next: string) {
    setWhat(next);
    setCopied(false);
    const pack = kindOf(next)?.pack;
    if (pack) {
      setServings(String(pack.servings));
      setProtein(String(pack.protein));
    }
    setPrice("");
  }

  async function share() {
    const q = new URLSearchParams({ what, price, ...(kind ? { servings, protein } : {}) });
    const url = `${window.location.origin}/checker?${q}`;
    trackEvent("checker_share", { what });
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ title: "Is this a good price for protein?", url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      }
    } catch {
      /* closing the share sheet is not an error */
    }
  }

  const max = kind ? Math.max(kind.prices.at(-1)! * 1.08, result?.per10 ?? 0) : 0;

  return (
    <div className="grid items-stretch gap-6 lg:grid-cols-[1fr_1.05fr] lg:gap-0">
      <form onSubmit={(e) => e.preventDefault()} className="grid content-start gap-5 lg:pr-12">
        <div>
          <label htmlFor={`${id}-what`} className="block font-bold">
            What is it?
          </label>
          <select id={`${id}-what`} value={what} onChange={(e) => pick(e.target.value)} className="field mt-1.5">
            <optgroup label="Packaged">
              {data.kinds.map((k) => (
                <option key={k.slug} value={k.slug}>
                  {k.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Groceries">
              {data.foods.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-price`} className="block font-bold">
            {food ? `Price for ${food.unit}` : "Price of the whole pack"}
          </label>
          <div className="relative mt-1.5">
            <span aria-hidden="true" className="absolute inset-y-0 left-3.5 grid place-items-center text-2xl font-bold">
              $
            </span>
            <input
              id={`${id}-price`}
              inputMode="decimal"
              autoComplete="off"
              placeholder={food ? "0.00" : "for example 54.99"}
              value={price}
              onChange={(e) => {
                setPrice(e.target.value);
                setCopied(false);
              }}
              className="field pl-9 text-2xl font-bold placeholder:text-lg placeholder:font-normal placeholder:text-ink-soft"
            />
          </div>
        </div>
        {kind && (
          <div className="grid grid-cols-2 items-end gap-4">
            <div>
              <label htmlFor={`${id}-servings`} className="block font-bold first-letter:uppercase">
                {kind.pack.word}
              </label>
              <input id={`${id}-servings`} inputMode="decimal" autoComplete="off" value={servings} onChange={(e) => setServings(e.target.value)} className="field mt-1.5" />
            </div>
            <div>
              <label htmlFor={`${id}-protein`} className="block font-bold">
                Protein in each, in grams
              </label>
              <input id={`${id}-protein`} inputMode="decimal" autoComplete="off" value={protein} onChange={(e) => setProtein(e.target.value)} className="field mt-1.5" />
            </div>
          </div>
        )}
        <p className="text-[0.95rem] text-ink-soft">
          {kind ? "Both numbers are on the nutrition label." : "Bone and other waste are already taken off."} Nothing you type leaves your browser.
        </p>
      </form>

      <div className="flex flex-col rounded-tag bg-black p-3 text-black sm:p-4">
        <div className="grid flex-1 overflow-hidden rounded-tag bg-white sm:grid-cols-[1.1fr_1fr]">
          <div className="flex min-h-44 flex-col justify-between bg-price p-4 sm:p-5">
            <p className="font-bold">10 grams of protein cost</p>
            <p className="figure text-[clamp(4.5rem,3rem+7vw,8.5rem)]">
              {result ? <Rolling cents={result.per10} /> : <span aria-hidden="true">?</span>}
            </p>
          </div>
          <output aria-live="polite" className="flex flex-col justify-center gap-2.5 p-4 sm:p-5">
            {result ? (
              <>
                <span className="sr-only">{unitPrice(result.per10)} per 10 grams of protein.</span>
                <Verdict level={result.level} className="self-start text-[1.15rem]" />
                {kind && <span className="font-bold first-letter:uppercase">{levelText(result.level, kind.club != null)}.</span>}
                {result.lines.map((line) => (
                  <span key={line} className="text-[0.97rem] leading-snug">
                    {line}
                  </span>
                ))}
              </>
            ) : (
              <span className="text-[1.05rem]">Type the price you see in the store or online, and this tag tells you if it is a good one.</span>
            )}
          </output>
        </div>
        {kind && (
          <div className="mt-3 rounded-tag bg-white p-3">
            <div className="strip" role="img" aria-label={`${kind.prices.length} list prices, from ${unitPrice(kind.prices[0])} to ${unitPrice(kind.prices.at(-1)!)} per 10 g of protein`}>
              {kind.prices.map((p, i) => (
                <span key={i} aria-hidden="true" className="strip-line" style={{ left: `${(p / max) * 100}%` }} data-tip={unitPrice(p)} />
              ))}
              {result && <span aria-hidden="true" className="strip-line strip-on" style={{ left: `${(result.per10 / max) * 100}%` }} data-tip="your price" />}
            </div>
            <p className="mt-2 text-[0.9rem] text-ink-soft">
              Each line is one maker's list price for {kind.name.toLowerCase()}. Yours is the orange one.
            </p>
          </div>
        )}
        {(shareable || food) && (
          <div className="mt-3 flex flex-wrap gap-3">
            {shareable && (
              <button type="button" onClick={share} disabled={!result} className="btn border-white bg-black text-white hover:bg-white hover:text-black disabled:opacity-45">
                {copied ? "Link copied" : "Share this result"}
              </button>
            )}
            {food && (
              <Link href={food.href} className="btn border-white bg-black text-white hover:bg-white hover:text-black">
                Prices for {food.name.toLowerCase()}
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
