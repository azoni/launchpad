/**
 * Portions of food with their protein and price, and how they add up to a day. No market data in
 * here, so the calculator can use it in the browser.
 */

export interface Portion {
  id: string;
  /** "Eggs" */
  name: string;
  /** one portion: "1 large egg" */
  portion: string;
  protein: number;
  /** cents, may be fractional */
  cents: number;
  href: string;
  /** where the price comes from */
  basis: "average" | "ads" | "maker";
  /** how amounts of it are counted, when a whole day's protein comes from this alone */
  count?: { protein: number; one: string; many: string; step: number };
}

export interface DayData {
  portions: Portion[];
  /** cents for 10 g of protein from the ten foods of the protein basket */
  mix: number;
  month: string;
}

/** Days to start from: portions are added in this order until the target is reached. */
export const PRESETS = {
  ordinary: {
    label: "Ordinary groceries",
    order: ["eggs", "eggs", "milk-low-fat", "chicken-breast", "bread", "dried-beans", "greek-yogurt", "pasta", "chicken-breast", "milk-low-fat", "cheddar", "chicken-breast", "cottage-cheese", "eggs", "eggs", "chicken-breast", "greek-yogurt", "dried-beans", "chicken-breast"],
  },
  meatless: {
    label: "No meat",
    order: ["eggs", "eggs", "milk-low-fat", "bread", "dried-beans", "greek-yogurt", "pasta", "cottage-cheese", "cheddar", "dried-beans", "milk-low-fat", "eggs", "whey", "greek-yogurt", "cottage-cheese", "dried-beans", "whey", "eggs", "milk-low-fat"],
  },
  ready: {
    label: "Nothing to cook",
    order: ["shake", "bar", "greek-yogurt", "milk-low-fat", "bread", "cheddar", "shake", "cottage-cheese", "bar", "greek-yogurt", "shake", "bread", "cheddar", "bar", "shake"],
  },
} as const;

export type PresetId = keyof typeof PRESETS;

/** How many portions of each food make up a day that comes close to the target. */
export function fillDay(preset: PresetId, portions: Portion[], target: number): Record<string, number> {
  const protein = Object.fromEntries(portions.map((p) => [p.id, p.protein]));
  const day: Record<string, number> = {};
  let sum = 0;
  for (const id of PRESETS[preset].order) {
    if (sum >= target - 3) break;
    if (!protein[id]) continue;
    // a portion that overshoots by far is left out for a smaller one further down
    if (sum + protein[id] > target + 12) continue;
    day[id] = (day[id] ?? 0) + 1;
    sum += protein[id];
  }
  return day;
}

/** "15 eggs", "1 lb 3 oz, raw", "3½ bottles" */
export function amountOf(count: NonNullable<Portion["count"]>, target: number): string {
  const n = Math.max(count.step, Math.round(target / count.protein / count.step) * count.step);
  if (count.one === "oz, raw" && n >= 16) {
    const rest = n % 16;
    return `${Math.floor(n / 16)} lb${rest ? ` ${rest} oz` : ""}, raw`;
  }
  const whole = Math.floor(n);
  const text = n === whole ? String(whole) : `${whole || ""}½`;
  return `${text} ${n <= 1 ? count.one : count.many}`;
}
