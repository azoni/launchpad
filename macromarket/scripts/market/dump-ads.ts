/** Save every row of the given USDA ad reports as JSON. */
import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { parseAdReport } from "../../src/lib/market/adReport";
import { pdfPages } from "../../src/lib/market/pdf";
(async () => {
  const [out, ...files] = process.argv.slice(2);
  const all: Record<string, unknown> = {};
  await Promise.all(files.map(async (f) => { all[basename(f, ".pdf")] = parseAdReport(await pdfPages(new Uint8Array(readFileSync(f)))); }));
  writeFileSync(out, JSON.stringify(all));
})();
