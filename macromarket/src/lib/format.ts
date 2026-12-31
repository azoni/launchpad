/** Formatting. Money comes in as US cents and may be fractional. */

/** "$4.02", "$1,204.50" */
export function dollars(cents: number): string {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

/** "$45", "$1.33": no cents where there are none */
export const wholeDollars = (cents: number) => dollars(cents).replace(".00", "");

/** An amount the way shelf tags print it and people say it: "39¢" below a dollar, "$1.35" above. */
export function unitPrice(cents: number): string {
  const rounded = Math.round(cents);
  return rounded < 100 ? `${rounded}¢` : dollars(rounded);
}

/** "2.5 g", "102 g", "1,900 g"; the number and its unit stay on one line */
export function grams(g: number): string {
  return `${(g >= 20 ? Math.round(g) : Math.round(g * 10) / 10).toLocaleString("en-US")}\u00a0g`;
}

/** A name or a size in which a number keeps its unit on the same line: "Shake, 32 g", "12-pack, 11 oz" */
export const unbroken = (text: string) => text.replace(/(\d) (?=(?:g|oz|lb|ct)\b)/g, "$1\u00a0");

/** "1,776" for a sentence that says "grams" */
export const whole = (n: number) => Math.round(n).toLocaleString("en-US");

const NUMBERS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/** "seven" from 7, the way small numbers stand in a sentence */
export const inWords = (n: number) => NUMBERS[n] ?? String(n);

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "November 2026" from "2026-11" */
export function monthName(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

/** "December 30, 2026" from "2026-12-30" (or a full time stamp) */
export function dayName(day: string): string {
  const [y, m, d] = day.slice(0, 10).split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

/** "Dec 30" */
export function shortDay(day: string): string {
  const [, m, d] = day.slice(0, 10).split("-").map(Number);
  return `${MONTHS[m - 1].slice(0, 3)} ${d}`;
}

/** The day in the United States, "2026-12-30": ads and sales end by the store's clock, not by ours. */
export const usDay = (now = new Date()) => now.toLocaleDateString("en-CA", { timeZone: "America/New_York" });

/** "December 19 to 31, 2026", "December 26, 2026 to January 6, 2027" */
export function dayRange(from: string, to: string): string {
  const [y1, m1, d1] = from.split("-").map(Number);
  const [y2, m2, d2] = to.split("-").map(Number);
  if (y1 !== y2) return `${dayName(from)} to ${dayName(to)}`;
  if (m1 !== m2) return `${MONTHS[m1 - 1]} ${d1} to ${MONTHS[m2 - 1]} ${d2}, ${y1}`;
  return `${MONTHS[m1 - 1]} ${d1} to ${d2}, ${y1}`;
}
