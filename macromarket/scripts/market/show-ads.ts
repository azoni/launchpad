/**
 * Read saved USDA ad reports and print what the site would take from them.
 *
 *   npx tsx scripts/market/show-ads.ts path/to/ams_2756.pdf [more.pdf]
 */
import { readFileSync } from "node:fs";
import { parseAdReport } from "../../src/lib/market/adReport";
import { pdfPages } from "../../src/lib/market/pdf";

async function main() {
  for (const file of process.argv.slice(2)) {
    const report = parseAdReport(await pdfPages(new Uint8Array(readFileSync(file))));
    console.log(`\n${file}: ${report.from} to ${report.to}, ${report.outlets} stores, ${report.rows.length} rows`);
    const advertised = report.rows.filter((r) => r.now);
    advertised.sort((a, b) => b.now!.stores - a.now!.stores);
    for (const r of advertised.slice(0, 40)) {
      console.log(
        `${String(r.now!.stores).padStart(6)}  $${r.now!.price.toFixed(2)}  (last week ${r.lastWeek?.price ?? "-"}, last year ${r.lastYear?.price ?? "-"})  ${r.unit} | ${r.item} | ${r.grade} | ${r.condition}`,
      );
    }
  }
}

main();
