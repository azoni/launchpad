"use client";

import Link from "next/link";
import { useId, useMemo, useState, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics/posthog";
import { amountOf, fillDay, PRESETS, type DayData, type Portion, type PresetId } from "@/lib/catalog/portions";
import { dollars, unitPrice, wholeDollars } from "@/lib/format";
import { GOALS, LB_PER_KG } from "@/lib/nutrition";
import { cn } from "@/lib/utils";
import { Rolling } from "./Rolling";

const number = (text: string) => Number(text.replace(",", ".").replace(/[^0-9.]/g, "")) || 0;
const toFive = (n: number) => Math.round(n / 5) * 5;
const DAYS = 30.4;

/** a month, without cents */
const month = (cents: number) => wholeDollars(Math.round((cents * DAYS) / 100) * 100);

const BASIS: Record<Portion["basis"], string> = {
  average: "US average",
  ads: "supermarket ads",
  maker: "middle of the list prices",
};

/** Weight and goal give a range of grams; the rest of the page shows what that costs. */
export function Calculator({ data, packs }: { data: DayData; packs: Record<string, ReactNode> }) {
  const id = useId();
  const [weight, setWeight] = useState("150");
  const [unit, setUnit] = useState<"lb" | "kg">("lb");
  const [goalId, setGoalId] = useState(GOALS[0].id);
  /** grams to plan with, once the slider was moved */
  const [picked, setPicked] = useState<number | null>(null);
  const [preset, setPreset] = useState<PresetId>("ordinary");
  /** the day as changed by hand */
  const [own, setOwn] = useState<Record<string, number> | null>(null);
  const [copied, setCopied] = useState(false);

  const goal = GOALS.find((g) => g.id === goalId)!;
  const kg = number(weight) / (unit === "lb" ? LB_PER_KG : 1);
  const valid = kg >= 30 && kg <= 300;
  const low = Math.round(kg * goal.low);
  const high = Math.round(kg * goal.high);
  const target = picked ?? (valid ? toFive((low + high) / 2) : 80);

  const day = useMemo(() => own ?? fillDay(preset, data.portions, target), [own, preset, data, target]);
  const lines = data.portions.flatMap((p) => (day[p.id] ? [{ p, n: day[p.id] }] : []));
  const protein = lines.reduce((sum, { p, n }) => sum + p.protein * n, 0);
  const cents = lines.reduce((sum, { p, n }) => sum + p.cents * n, 0);

  const alone = data.portions.filter((p) => p.count).sort((a, b) => a.cents / a.protein - b.cents / b.protein);

  function change(portion: string, by: number) {
    const next = { ...day, [portion]: Math.max(0, Math.min(20, (day[portion] ?? 0) + by)) };
    setOwn(next);
    setCopied(false);
  }

  function start(next: PresetId) {
    setPreset(next);
    setOwn(null);
    setCopied(false);
    trackEvent("calculator_day", { preset: next });
  }

  function switchUnit(next: "lb" | "kg") {
    if (next === unit) return;
    const n = number(weight);
    if (n) setWeight(String(Math.round(next === "kg" ? n / LB_PER_KG : n * LB_PER_KG)));
    setUnit(next);
  }

  async function copy() {
    const text = [
      `A day with ${Math.round(protein)} g of protein for ${dollars(cents)}:`,
      ...lines.map(({ p, n }) => `${n} × ${p.name.toLowerCase()} (${p.portion})`),
      `${window.location.origin}/calculator`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      trackEvent("calculator_copy");
    } catch {
      /* the browser did not allow it; the list is still on the screen */
    }
  }

  return (
    <div className="stack">
      <div className="grid items-stretch gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-0">
        <form onSubmit={(e) => e.preventDefault()} className="grid content-start gap-6 lg:pr-12">
          <div>
            <label htmlFor={`${id}-weight`} className="block font-bold">
              Your weight
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id={`${id}-weight`}
                inputMode="decimal"
                autoComplete="off"
                value={weight}
                onChange={(e) => {
                  setWeight(e.target.value);
                  setPicked(null);
                }}
                aria-describedby={`${id}-weight-note`}
                className="field min-w-0 flex-1 text-2xl font-bold"
              />
              <fieldset className="flex shrink-0 overflow-hidden rounded-tag border-2 border-black">
                <legend className="sr-only">Unit</legend>
                {(["lb", "kg"] as const).map((u) => (
                  <label key={u} className={cn("grid min-w-14 cursor-pointer place-items-center px-3 font-bold has-focus-visible:outline-3 has-focus-visible:-outline-offset-3", unit === u ? "bg-black text-white" : "bg-white")}>
                    <input type="radio" name={`${id}-unit`} value={u} checked={unit === u} onChange={() => switchUnit(u)} className="sr-only" />
                    {u === "lb" ? "lb" : "kg"}
                  </label>
                ))}
              </fieldset>
            </div>
            <p id={`${id}-weight-note`} className="mt-2 text-[0.95rem] text-ink-soft">
              A lot of weight to lose? Type your goal weight. Your full weight would give a number that is too high.
            </p>
          </div>
          <fieldset>
            <legend className="font-bold">What fits you best?</legend>
            <div className="mt-1.5 grid gap-2">
              {GOALS.map((g) => (
                <label
                  key={g.id}
                  className={cn(
                    "flex min-h-13 cursor-pointer items-center justify-between gap-4 rounded-tag border-2 border-black px-3.5 py-1.5 leading-tight has-focus-visible:outline-3 has-focus-visible:outline-offset-2",
                    g.id === goalId ? "bg-black text-white" : "bg-white hover:bg-steel",
                  )}
                >
                  <input
                    type="radio"
                    name={`${id}-goal`}
                    value={g.id}
                    checked={g.id === goalId}
                    onChange={() => {
                      setGoalId(g.id);
                      setPicked(null);
                    }}
                    className="sr-only"
                  />
                  <span>
                    <b className="block">{g.label}</b>
                    <span className={cn("text-[0.92rem]", g.id !== goalId && "text-ink-soft")}>{g.text}</span>
                  </span>
                  <span className="shrink-0 text-right text-[0.92rem] tabular-nums">
                    {g.low === g.high ? g.low : `${g.low} to ${g.high}`} g
                    <span className="block">per kg</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </form>

        <div className="flex flex-col rounded-tag bg-black p-3 text-black sm:p-4">
          <div className="flex flex-1 flex-col justify-between gap-6 rounded-t-tag bg-white p-4 sm:p-6">
            <output aria-live="polite" className="block">
              <span className="block font-bold">Your protein a day</span>
              <span className="figure mt-3 block text-[clamp(4rem,2.4rem+6.6vw,7.4rem)]">
                {valid ? (low === high ? `${low} g` : <>{low} to {high} g</>) : "?"}
              </span>
              <span className="mt-4 block text-[1.02rem] leading-snug">
                {valid ? (
                  <>
                    {goal.low === goal.high ? goal.low : `${goal.low} to ${goal.high}`} grams for each kilogram you weigh: {goal.from}.
                  </>
                ) : (
                  "Type a weight between 66 and 660 pounds, or 30 and 300 kilograms."
                )}
              </span>
            </output>
            <div>
              <label htmlFor={`${id}-target`} className="flex items-baseline justify-between gap-4 font-bold">
                Plan with
                <span className="figure text-[2.2rem]">{target} g</span>
              </label>
              <input
                id={`${id}-target`}
                type="range"
                min={40}
                max={240}
                step={5}
                value={target}
                onChange={(e) => setPicked(Number(e.target.value))}
                className="slider mt-1"
              />
            </div>
          </div>
          <div className="mt-0.5 grid grid-cols-[1.25fr_1fr] overflow-hidden rounded-b-tag">
            <div className="bg-price p-4 sm:px-6">
              <p className="figure text-[clamp(3rem,2.2rem+3vw,4.6rem)]">
                <span className="sr-only">{dollars((data.mix * target) / 10)}</span>
                <Rolling text={dollars((data.mix * target) / 10)} />
              </p>
              <p className="mt-2 text-[0.95rem] leading-tight font-semibold">a day from ordinary groceries</p>
            </div>
            <div className="bg-white p-4 sm:px-6">
              <p className="figure text-[clamp(3rem,2.2rem+3vw,4.6rem)]">{month((data.mix * target) / 10)}</p>
              <p className="mt-2 text-[0.95rem] leading-tight font-semibold">a month</p>
            </div>
          </div>
        </div>
      </div>

      <section aria-labelledby={`${id}-day`}>
        <h2 id={`${id}-day`} className="text-head">
          Put a day together
        </h2>
        <p className="prose-width mt-3">Start with one of these days, then add and take away. The receipt keeps count of the protein and the price.</p>
        <div role="group" aria-label="Days to start from" className="mt-5 flex flex-wrap gap-2">
          {(Object.keys(PRESETS) as PresetId[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => start(p)}
              aria-pressed={p === preset && !own}
              className={cn("btn", p === preset && !own ? "btn-solid" : "btn-plain")}
            >
              {PRESETS[p].label}
            </button>
          ))}
        </div>
        <div className="mt-6 grid items-start gap-8 lg:grid-cols-[1.25fr_1fr]">
          <div>
          <ul className="border-t-2 border-black">
            {data.portions.map((p) => {
              const n = day[p.id] ?? 0;
              return (
                <li key={p.id} className={cn("flex items-center gap-3 border-b-[1.5px] border-black py-1.5 sm:gap-4", n > 0 && "bg-steel")}>
                  <span aria-hidden="true" className="hidden w-13 shrink-0 sm:block">
                    {packs[p.id]}
                  </span>
                  <span className="min-w-0 flex-1 py-1 leading-tight max-sm:pl-2">
                    <Link href={p.href} className="link font-bold">
                      {p.name}
                    </Link>
                    <span className="mt-0.5 block text-[0.92rem] text-ink-soft">
                      {p.portion}, {Math.round(p.protein)} g
                    </span>
                  </span>
                  <span className="shrink-0 text-right leading-tight tabular-nums">
                    <b>{dollars(p.cents)}</b>
                  </span>
                  <span className="flex shrink-0 items-center pr-1 sm:pr-2">
                    <button type="button" onClick={() => change(p.id, -1)} disabled={!n} aria-label={`One less: ${p.name}, ${p.portion}`} className="step disabled:opacity-25">
                      <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
                        <path d="M2 8H14" stroke="currentColor" strokeWidth="3" />
                      </svg>
                    </button>
                    <span aria-live="polite" className="w-7 text-center text-[1.15rem] font-bold tabular-nums">
                      {n}
                      <span className="sr-only">{n === 1 ? " portion" : " portions"}</span>
                    </span>
                    <button type="button" onClick={() => change(p.id, 1)} aria-label={`One more: ${p.name}, ${p.portion}`} className="step">
                      <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
                        <path d="M2 8H14M8 2V14" stroke="currentColor" strokeWidth="3" />
                      </svg>
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
            {/* on a phone the receipt is further down: keep its two numbers in sight */}
            <p aria-hidden="true" className="sticky bottom-0 z-10 flex items-center justify-between bg-black px-4 py-3 font-bold text-white tabular-nums lg:hidden">
              <span>
                {Math.round(protein)} of {target} g
              </span>
              <span className="figure text-[1.9rem]">{dollars(cents)}</span>
            </p>
          </div>

          <div className="rounded-tag bg-steel-deep px-4 pt-6 pb-8 sm:px-8 lg:sticky lg:top-24">
            <div className="receipt mx-auto max-w-sm bg-white px-5 pt-5 pb-9 text-[0.97rem] leading-snug tabular-nums">
              <p className="font-tag text-[1.5rem] leading-none font-[850]">MacroMarket</p>
              <p className="mt-1 text-ink-soft">One day of protein</p>
              <ul className="mt-4 border-t-2 border-dashed border-black pt-2">
                {lines.length === 0 && <li className="py-3">Nothing yet. Add something from the list.</li>}
                {lines.map(({ p, n }) => (
                  <li key={p.id} className="grid grid-cols-[1.6rem_1fr_3.2rem_3.6rem] py-1">
                    <span>{n}</span>
                    <span>{p.name}</span>
                    <span className="text-right">{Math.round(p.protein * n)} g</span>
                    <span className="text-right">{dollars(p.cents * n)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-2 border-t-2 border-dashed border-black pt-3">
                <p className="flex justify-between font-bold">
                  <span>Protein</span>
                  <span>
                    {Math.round(protein)} of {target} g
                  </span>
                </p>
                <div aria-hidden="true" className="mt-1.5 h-3 bg-steel">
                  <div className="h-full bg-black transition-[width] duration-300" style={{ width: `${Math.min(100, (protein / target) * 100)}%` }} />
                </div>
                <div className="mt-4 grid grid-cols-2 bg-price">
                  <p className="p-3">
                    <span className="block text-[0.9rem] leading-tight font-semibold">Total for the day</span>
                    <span className="figure mt-1.5 block text-[2.9rem]">
                      <span className="sr-only">{dollars(cents)}</span>
                      <Rolling text={dollars(cents)} />
                    </span>
                  </p>
                  <p className="border-l-2 border-black p-3">
                    <span className="block text-[0.9rem] leading-tight font-semibold">10 g of protein</span>
                    <span className="figure mt-1.5 block text-[2.9rem]">{protein ? unitPrice((cents / protein) * 10) : "?"}</span>
                  </p>
                </div>
                <p className="mt-3">
                  {cents > 0 ? `That is ${month(cents)} a month, if every day looks like this.` : "The total appears here."} Your other food is not counted.
                </p>
              </div>
            </div>
            <button type="button" onClick={copy} disabled={!lines.length} className="btn btn-plain mx-auto mt-6 flex disabled:opacity-45">
              {copied ? "Copied" : "Copy this day"}
            </button>
          </div>
        </div>
      </section>

      <section aria-labelledby={`${id}-alone`}>
        <h2 id={`${id}-alone`} className="text-head">
          What {target} g cost from one food
        </h2>
        <p className="prose-width mt-3">Nobody eats like this, but it shows what each food asks for the same protein.</p>
        <table className="ptable mt-5">
          <caption className="sr-only">Amount and price of {target} g of protein from single foods</caption>
          <thead>
            <tr>
              <th scope="col">Food</th>
              <th scope="col" className="max-sm:hidden">
                For {target} g of protein
              </th>
              <th scope="col">A day</th>
              <th scope="col">A month</th>
              <th scope="col" className="ptable-unit">
                10 g
              </th>
            </tr>
          </thead>
          <tbody>
            {alone.map((p) => {
              const per10 = (p.cents / p.protein) * 10;
              const perDay = (per10 * target) / 10;
              return (
                <tr key={p.id}>
                  <th scope="row">
                    <Link href={p.href} className="link font-bold">
                      {p.name}
                    </Link>
                    <span className="block text-[0.9rem] text-ink-soft">
                      <span className="sm:hidden">{amountOf(p.count!, target)}</span>
                      <span className="max-sm:hidden">{BASIS[p.basis]}</span>
                    </span>
                  </th>
                  <td className="max-sm:hidden">{amountOf(p.count!, target)}</td>
                  <td className="font-bold">{dollars(perDay)}</td>
                  <td>{month(perDay)}</td>
                  <td className="ptable-unit">
                    <span className="figure text-[1.6rem]">{unitPrice(per10)}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
