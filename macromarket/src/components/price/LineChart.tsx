"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Checked for colour blindness and contrast on white; always given out in this order. */
export const SERIES_COLORS = ["#c8281c", "#1f62c4", "#0a7538", "#7a3fb0"];

export interface ChartSeries {
  name: string;
  /** one value per step, in cents; null where nothing was published */
  values: (number | null)[];
}

/** A round top for the axis and the distance between its lines. */
function axis(max: number) {
  const unit = 10 ** Math.floor(Math.log10(max));
  const step = [0.25, 0.5, 1, 2, 2.5, 5].map((s) => s * unit).find((s) => max / s <= 5)!;
  return { top: Math.ceil(max / step) * step, step };
}

const say = (cents: number) => (cents < 99.5 ? `${Math.round(cents)}¢` : `$${(cents / 100).toFixed(2)}`);

/**
 * Lines over time. The lines stretch with the page, the words around them do not: they are plain
 * text placed on top. Pointer, touch or arrow keys read out one step for all lines.
 */
export function LineChart({
  steps,
  series,
  years,
  label,
  className,
  small = false,
}: {
  /** what each step is called when it is read out: "November 2026" */
  steps: string[];
  series: ChartSeries[];
  /** names under the axis, and the step they stand at */
  years: { at: number; text: string }[];
  label: string;
  className?: string;
  small?: boolean;
}) {
  const plot = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<number | null>(null);
  const last = steps.length - 1;
  // one line alone is a price: green, like every price on the site
  const colors = series.length === 1 ? ["var(--color-green)"] : SERIES_COLORS;
  const { top, step } = axis(Math.max(...series.flatMap((s) => s.values.map((v) => v ?? 0))));
  const lines = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const x = (i: number) => (i / last) * 100;
  const y = (v: number) => 100 - (v / top) * 100;

  // a month without a survey is bridged, not drawn as a drop
  const path = (values: (number | null)[]) =>
    values
      .flatMap((v, i) => (v == null ? [] : [`${x(i).toFixed(2)} ${y(v).toFixed(2)}`]))
      .map((point, i) => (i ? "L" : "M") + point)
      .join("");

  // names at the right end, pushed apart until none covers another
  const gap = small ? 13 : 7.5;
  const ends = series
    .map((s, i) => ({ i, name: s.name, value: s.values.findLast((v) => v != null) ?? 0 }))
    .sort((a, b) => b.value - a.value)
    .map((e) => ({ ...e, top: y(e.value) }));
  for (let i = 1; i < ends.length; i++) ends[i].top = Math.max(ends[i].top, ends[i - 1].top + gap);
  for (let i = ends.length - 1, limit = 100; i >= 0; i--, limit -= gap) ends[i].top = Math.min(ends[i].top, limit);

  function find(clientX: number) {
    const box = plot.current!.getBoundingClientRect();
    setAt(Math.min(last, Math.max(0, Math.round(((clientX - box.left) / box.width) * last))));
  }

  const readout = (i: number) =>
    `${steps[i]}: ${series.map((s) => `${s.name} ${s.values[i] == null ? "no figure" : say(s.values[i])}`).join(", ")}`;

  return (
    <figure className={className}>
      {/* on a phone the names stand above, so that the lines get the full width */}
      {series.length > 1 && (
        <div className="mb-5 flex flex-wrap gap-x-5 gap-y-2 text-[0.95rem] leading-tight sm:hidden" aria-hidden="true">
          {ends.map((e) => (
            <span key={e.name} className="flex items-center gap-2">
              <span className="h-1 w-5 shrink-0" style={{ background: colors[e.i] }} />
              <span>
                {e.name} <b>{say(e.value)}</b>
              </span>
            </span>
          ))}
        </div>
      )}
      <div className={cn("grid grid-cols-[2.9rem_minmax(0,1fr)]", series.length > 1 && "sm:grid-cols-[2.9rem_minmax(0,1fr)_10.5rem]")}>
        <div className="relative text-right text-[0.85rem] text-ink-soft" aria-hidden="true">
          {lines.map((v) => (
            <span key={v} className="absolute right-2 -translate-y-1/2" style={{ top: `${y(v)}%` }}>
              {v === 0 ? "0" : say(v)}
            </span>
          ))}
        </div>
        <div
          ref={plot}
          tabIndex={0}
          role="img"
          aria-label={at == null ? label : readout(at)}
          className={cn("relative touch-pan-y", small ? "h-36" : "h-64 sm:h-80")}
          onPointerMove={(e) => find(e.clientX)}
          onPointerDown={(e) => find(e.clientX)}
          onPointerLeave={() => setAt(null)}
          onBlur={() => setAt(null)}
          onKeyDown={(e) => {
            const move = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
            if (!move) return;
            e.preventDefault();
            setAt((i) => Math.min(last, Math.max(0, i == null ? last : i + move)));
          }}
        >
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
            {lines.map((v) => (
              <line
                key={v}
                x1="0"
                x2="100"
                y1={y(v)}
                y2={y(v)}
                stroke={v === 0 ? "var(--color-edge)" : "var(--color-line)"}
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {series.map((s, i) => (
              <path
                key={s.name}
                d={path(s.values)}
                fill="none"
                stroke={colors[i]}
                strokeWidth="2.5"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {at != null && <line x1={x(at)} x2={x(at)} y1="0" y2="100" stroke="var(--color-edge)" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
          </svg>
          {at != null && (
            <div aria-hidden="true" className="pointer-events-none">
              {series.map((s, i) => {
                const v = s.values[at];
                return v == null ? null : (
                  <span
                    key={s.name}
                    className="absolute size-3 -translate-1/2 rounded-full border-2 border-white"
                    style={{ left: `${x(at)}%`, top: `${y(v)}%`, background: colors[i] }}
                  />
                );
              })}
              <div
                className="absolute top-0 z-10 w-max rounded-box border border-line bg-paper px-3 py-2 text-[0.9rem] leading-snug shadow-[0_6px_18px_-8px_rgb(0_0_0/0.35)]"
                style={x(at) > 50 ? { right: `calc(${100 - x(at)}% + 12px)` } : { left: `calc(${x(at)}% + 12px)` }}
              >
                <b>{steps[at]}</b>
                {series.map((s, i) => {
                  const v = s.values[at];
                  return (
                    <span key={s.name} className="flex items-center gap-2">
                      <span className="h-1 w-3.5 shrink-0" style={{ background: colors[i] }} />
                      <span className="flex-1">{s.name}</span>
                      <b className="pl-3">{v == null ? "none" : say(v)}</b>
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        {series.length > 1 && (
          <div className="relative text-[0.9rem] leading-tight max-sm:hidden" aria-hidden="true">
            {ends.map((e) => (
              <span
                key={e.name}
                className="absolute left-2.5 -translate-y-1/2 border-l-4 pl-1.5 whitespace-nowrap"
                style={{ top: `${e.top}%`, borderColor: colors[e.i] }}
              >
                {e.name} <b>{say(e.value)}</b>
              </span>
            ))}
          </div>
        )}
        <span />
        <div className="relative mt-2 h-6 text-[0.85rem] text-ink-soft" aria-hidden="true">
          {years.map((t, i) => (
            <span
              key={t.text}
              className={cn("absolute", (years.length - 1 - i) % 2 && "max-sm:hidden", x(t.at) > 97 ? "-translate-x-full" : x(t.at) > 2 && "-translate-x-1/2")}
              style={{ left: `${x(t.at)}%` }}
            >
              {t.text}
            </span>
          ))}
        </div>
      </div>
    </figure>
  );
}
