"use client";

import Link from "next/link";
import { useId, useMemo, useState, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics/posthog";
import { amountOf, fillDay, PRESETS, type DayData, type Portion, type PresetId } from "@/lib/catalog/portions";
import { dollars, unitPrice, wholeDollars } from "@/lib/format";
import { GOALS, LB_PER_KG } from "@/lib/nutrition";
import { cn } from "@/lib/utils";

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
export function Calculator({ data, photos }: { data: DayData; photos: Record<string, ReactNode> }) {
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
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
        <form onSubmit={(e) => e.preventDefault()} className="grid content-start gap-6">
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
              <fieldset className="flex shrink-0 overflow-hidden rounded-box border border-edge">
                <legend className="sr-only">Unit</legend>
                {(["lb", "kg"] as const).map((u) => (
                  <label key={u} className={cn("grid min-w-14 cursor-pointer place-items-center px-3 font-bold has-focus-visible:outline-3 has-focus-visible:-outline-offset-3", unit === u ? "bg-green text-white" : "bg-white")}>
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
                    "flex min-h-13 cursor-pointer items-center gap-3 rounded-box border px-3.5 py-2 leading-tight has-focus-visible:outline-3 has-focus-visible:outline-offset-2",
                    g.id === goalId ? "border-green bg-green-soft" : "border-edge bg-white hover:bg-wash",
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
                    className="size-4.5 shrink-0 accent-green outline-none"
                  />
                  <span className="flex-1">
                    <b className="block font-semibold">{g.label}</b>
                    <span className="text-[0.92rem] text-ink-soft">{g.text}</span>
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

        <div className="panel flex flex-col gap-6">
          <output aria-live="polite" className="block">
            <span className="block font-semibold">Your protein a day</span>
            <span className="figure mt-1 block text-[clamp(2.7rem,2.1rem+3vw,4.4rem)]">{valid ? low === high ? `${low} g` : <>{low} to {high} g</> : "?"}</span>
            <span className="mt-2 block leading-snug">
              {valid ? (
                <>
                  {goal.low === goal.high ? goal.low : `${goal.low} to ${goal.high}`} grams for each kilogram you weigh: {goal.from}.
                </>
              ) : (
                "Type a weight between 66 and 660 pounds, or 30 and 300 kilograms."
              )}
            </span>
          </output>
          <div className="border-t border-line pt-5">
            <label htmlFor={`${id}-target`} className="flex items-baseline justify-between gap-4 font-semibold">
              Plan with
              <span className="figure text-[1.6rem]">{target} g</span>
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
          <div className="grid grid-cols-[1.25fr_1fr] gap-4 border-t border-line pt-5">
            <div>
              <p className="figure text-[clamp(2.3rem,1.8rem+2vw,3.4rem)] text-green">
                {dollars((data.mix * target) / 10)}
              </p>
              <p className="mt-0.5 text-[0.97rem] leading-tight">a day from ordinary groceries</p>
            </div>
            <div>
              <p className="figure text-[clamp(2.3rem,1.8rem+2vw,3.4rem)] text-green">{month((data.mix * target) / 10)}</p>
              <p className="mt-0.5 text-[0.97rem] leading-tight">a month</p>
            </div>
          </div>
        </div>
      </div>

      <section aria-labelledby={`${id}-day`}>
        <h2 id={`${id}-day`} className="text-head">
          Put a day together
        </h2>
        <p className="prose-width mt-3">Start with one of these days, then add and take away. Protein and price are added up as you go.</p>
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
          <ul className="border-t border-line">
            {data.portions.map((p) => {
              const n = day[p.id] ?? 0;
              return (
                <li key={p.id} className={cn("flex items-center gap-3 border-b border-line py-1.5 sm:gap-4", n > 0 && "bg-green-soft")}>
                  <span aria-hidden="true" className="w-13 shrink-0 max-[26rem]:hidden sm:w-16">
                    {photos[p.id]}
                  </span>
                  <span className="min-w-0 flex-1 py-1 leading-tight max-[26rem]:pl-2">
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
            {/* on a phone the total is further down: keep its two numbers in sight */}
            <p aria-hidden="true" className="sticky bottom-0 z-10 -mx-5 flex items-center justify-between border-t border-edge bg-paper px-5 py-2.5 font-semibold tabular-nums lg:hidden">
              <span>
                {Math.round(protein)} of {target} g
              </span>
              <span className="figure text-[1.7rem] text-green">{dollars(cents)}</span>
            </p>
          </div>

          <div className="panel lg:sticky lg:top-24">
            <h3 className="text-sub">Your day</h3>
            <ul className="mt-3 border-t border-line pt-2 text-[0.97rem] leading-snug tabular-nums">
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
            <p className="mt-2 flex justify-between border-t border-line pt-3 font-semibold tabular-nums">
              <span>Protein</span>
              <span>
                {Math.round(protein)} of {target} g
              </span>
            </p>
            <div aria-hidden="true" className="mt-1.5 h-2 overflow-hidden rounded-box bg-line">
              <div className="h-full bg-green transition-[width] duration-300" style={{ width: `${Math.min(100, (protein / target) * 100)}%` }} />
            </div>
            <div className="mt-5 grid grid-cols-2 gap-4">
              <p>
                <span className="figure block text-[2.3rem] text-green">{dollars(cents)}</span>
                <span className="block text-[0.95rem] leading-tight">for the day</span>
              </p>
              <p>
                <span className="figure block text-[2.3rem] text-green">{protein ? unitPrice((cents / protein) * 10) : "?"}</span>
                <span className="block text-[0.95rem] leading-tight">for 10 g of protein</span>
              </p>
            </div>
            <p className="mt-4 text-[0.97rem]">
              {cents > 0 ? `That is ${month(cents)} a month, if every day looks like this.` : "The total appears here."} Your other food is not counted.
            </p>
            <button type="button" onClick={copy} disabled={!lines.length} className="btn btn-plain mt-4 disabled:opacity-45">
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
                    <span className="figure text-[1.3rem] sm:text-[1.45rem]">{unitPrice(per10)}</span>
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
