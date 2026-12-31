import widths from "./letterWidths.json";

/** Text set in the shelf face, measured without a browser (widths: scripts/font-widths.mjs). */
const WIDTHS: Record<string, number> = widths;

/** how wide a line is, in multiples of its letter size */
export function lineWidth(text: string): number {
  let sum = 0;
  for (const letter of text) sum += WIDTHS[letter] ?? 420;
  return sum / 1000;
}

/** Breaks a text into the lines it takes at this size. */
export function wrapLines(text: string, width: number, size: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const longer = line ? `${line} ${word}` : word;
    if (line && lineWidth(longer) * size > width) {
      lines.push(line);
      line = word;
    } else {
      line = longer;
    }
  }
  return [...lines, line];
}

/** The same number of lines, as even as they can be: no single word left over at the end. */
function evenLines(text: string, width: number, size: number): string[] {
  const lines = wrapLines(text, width, size);
  for (let narrower = width - 8; narrower > width / 2; narrower -= 8) {
    if (Math.max(...text.split(" ").map(lineWidth)) * size > narrower) break;
    const tried = wrapLines(text, narrower, size);
    if (tried.length > lines.length) break;
    lines.splice(0, lines.length, ...tried);
  }
  return lines;
}

/** The largest letters with which a text fits into a box, and its lines. */
export function fitText(text: string, box: { width: number; height: number; max: number; lineHeight?: number }): { size: number; lines: string[] } {
  const { width, height, max, lineHeight = 0.95 } = box;
  const widestWord = Math.max(...text.split(" ").map(lineWidth));
  for (let size = Math.min(max, width / widestWord); size > 8; size -= 1) {
    const lines = wrapLines(text, width, size);
    if (lines.length * size * lineHeight <= height) return { size: Math.floor(size), lines: evenLines(text, width, Math.floor(size)) };
  }
  return { size: 8, lines: [text] };
}

/** A short text on one line. */
export const fitLine = (text: string, width: number, max: number) => Math.min(max, width / lineWidth(text));
