/**
 * Saves the words of a USDA ad report, for the tests: tsx scripts/market/save-report.ts eggs 3
 * keeps the first three pages in test/fixtures/ads-eggs.json. Do it again when the USDA changes
 * its layout, and write the figures you see in the PDF into test/ads.test.ts.
 */
import { writeFileSync } from "node:fs";
import { AD_REPORTS, type AdReportId } from "../../src/lib/market/foods";
import { pdfPages } from "../../src/lib/market/pdf";

async function main() {
  const [id, pages] = process.argv.slice(2);
  const response = await fetch(AD_REPORTS[id as AdReportId].url);
  const words = await pdfPages(new Uint8Array(await response.arrayBuffer()));
  const kept = words.slice(0, Number(pages) || 3).map((page) => page.map(({ x, y, text }) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10, text]));
  writeFileSync(`test/fixtures/ads-${id}.json`, `[\n${kept.map((p) => JSON.stringify(p)).join(",\n")}\n]\n`);
  console.log(id, words.length, "pages, kept", kept.length);
}
main();
