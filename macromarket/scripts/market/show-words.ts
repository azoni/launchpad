/**
 * Print the words of one page of a PDF with their places: how a new USDA report is laid out.
 *
 *   npx tsx scripts/market/show-words.ts report.pdf 3
 */
import { readFileSync } from "node:fs";
import { pdfPages } from "../../src/lib/market/pdf";

async function main() {
  const [file, page = "1", limit = "400"] = process.argv.slice(2);
  const pages = await pdfPages(new Uint8Array(readFileSync(file)));
  const words = [...(pages[Number(page) - 1] ?? [])].sort((a, b) => b.y - a.y || a.x - b.x);
  let y = NaN;
  let line = "";
  for (const w of words.slice(0, Number(limit))) {
    if (Math.abs(w.y - y) > 2.5 && line) {
      console.log(line);
      line = "";
    }
    if (!line) line = `${w.y.toFixed(0).padStart(4)} `;
    y = w.y;
    line += ` [${w.x.toFixed(0)}] ${w.text}`;
  }
  console.log(line);
}

main();
