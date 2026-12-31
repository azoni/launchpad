/**
 * USDA's weekly supermarket ad surveys ("Weekly Grocery Store … Feature Activity").
 *
 * The Agricultural Marketing Service reads the circulars and digital promotions of about 25,000
 * US supermarkets every week and publishes the average advertised price of each cut. Without a
 * login the numbers come only as a PDF, so this file reads the PDF by the position of its words:
 * the national table has fixed columns, and a name that wraps goes on in the line below.
 *
 * Two layouts: meat, poultry and eggs (Price Unit, Item, Environment, Condition) and dairy
 * (Commodity, Type, Pack Size, with conventional and organic on separate pages).
 *
 * Pure: no network and no clock, so the tests can feed it a saved report.
 */

export interface AdPrice {
  stores: number;
  /** average advertised price in dollars, weighted by stores */
  price: number;
}

export interface AdRow {
  /** "Per lb", "Per Carton"; for dairy the pack: "Gallon", "32 oz" */
  unit: string;
  /** "Drumsticks, Value"; for dairy "Yogurt, Greek" */
  item: string;
  /** "Conventional", "USDA Organic", "Antibiotic Free", as printed */
  grade: string;
  /** "Fresh", "Frozen", "Prepared"; empty for dairy */
  condition: string;
  /** null when no store advertised it that week */
  now: AdPrice | null;
  lastWeek: AdPrice | null;
  lastYear: AdPrice | null;
}

export interface AdReport {
  /** the ads in the survey end between these two days, "2026-12-19" to "2026-12-31" */
  from: string;
  to: string;
  /** how many stores the survey reads; the dairy report does not say */
  outlets: number | null;
  rows: AdRow[];
}

export interface PdfWord {
  x: number;
  y: number;
  text: string;
}

const NUMBER = /^(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$/;
const toNumber = (text: string) => Number(text.replace(/,/g, ""));

/** The longest step from one printed line to the next inside a table, in points. */
const LINE_STEP = 19;

function isoDay(us: string): string {
  const [month, day, year] = us.split("/");
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}

/** Two halves of a wrapped name: "Thin-" and "Sliced" belong together, other words get a space. */
const join = (a: string, b: string) => (b ? (a.endsWith("-") ? a + b : `${a} ${b}`.trim()) : a);

/** The words of one page, top to bottom, grouped into printed lines. */
function linesOf(words: PdfWord[]): PdfWord[][] {
  const lines: PdfWord[][] = [];
  for (const word of [...words].sort((a, b) => b.y - a.y || a.x - b.x)) {
    const line = lines.at(-1);
    if (line && Math.abs(line[0].y - word.y) < 2.5) line.push(word);
    else lines.push([word]);
  }
  return lines.map((line) => line.sort((a, b) => a.x - b.x));
}

interface Columns {
  dairy: boolean;
  /** the text columns in order, by their printed heading */
  labels: { name: string; x: number }[];
  stores: number[];
  price: number[];
}

/** Where the columns of a page begin, read off its heading line. Null for any other line. */
function columnsOf(line: PdfWord[]): Columns | null {
  const at = (label: string) => line.filter((w) => w.text.trim() === label).map((w) => w.x);
  const stores = at("Stores");
  const price = at("Wtd Avg");
  const dairy = at("Commodity").length === 1;
  if ((!dairy && at("Item").length !== 1) || stores.length !== 3 || price.length !== 3) return null;
  const labels = line
    .filter((w) => w.x < stores[0] - 5)
    .map((w) => ({ name: w.text.trim(), x: w.x }));
  if (dairy) {
    // The dairy headings stand in the middle of their columns; the words below begin further left.
    const [commodity, type, pack] = labels;
    if (labels.map((l) => l.name).join() !== "Commodity,Type,Pack Size") return null;
    commodity.x -= 20;
    type.x -= 32;
    pack.x -= 14;
  }
  return { dairy, labels, stores, price };
}

/**
 * The national table of a report. The regional tables that follow have other columns and are left
 * out: their heading line does not have the three pairs of columns.
 */
export function parseAdReport(pages: PdfWord[][]): AdReport {
  const firstPage = pages[0]?.map((w) => w.text).join(" ") ?? "";
  const period = /period of\s+(\d{1,2}\/\d{1,2}\/\d{4}) to (\d{1,2}\/\d{1,2}\/\d{4})/.exec(firstPage);
  if (!period) throw new Error("no survey period on the first page");

  const rows: AdRow[] = [];
  let unit = "";
  let outlets: number | null = null;

  for (const words of pages) {
    const lines = linesOf(words);
    if (outlets == null) {
      const line = lines.find((l) => l.some((w) => w.text.trim() === "Total Outlets"));
      const first = line?.map((w) => w.text.trim()).find((t) => NUMBER.test(t));
      if (first) outlets = toNumber(first);
    }
    const headingAt = lines.findIndex((line) => columnsOf(line) != null);
    let columns = headingAt < 0 ? null : columnsOf(lines[headingAt]);
    if (!columns) continue;

    const title = lines.slice(0, headingAt).flat().map((w) => w.text).join(" ");
    const pageGrade = /ORGANIC/.test(title) ? "Organic" : "Conventional";
    let row: AdRow | null = null;
    let lastY = lines[headingAt][0].y;

    for (const line of lines.slice(headingAt + 1)) {
      // Another heading on the same page: a second national table, or the regional ones.
      if (line.some((w) => /^(Item|Commodity)$/.test(w.text.trim()))) {
        columns = columnsOf(line);
        if (!columns) break;
        row = null;
        lastY = line[0].y;
        continue;
      }
      const step = lastY - line[0].y;
      lastY = line[0].y;
      const { labels, stores: storesAt, price: priceAt } = columns;
      const numbersFrom = Math.min(...storesAt, ...priceAt) - 14;
      const edges = [...labels.map((l) => l.x), numbersFrom];
      const numbers = line.filter((w) => w.x >= numbersFrom && NUMBER.test(w.text.trim()));
      const text: Record<string, string> = {};
      labels.forEach((label, k) => {
        text[label.name] = line
          .filter((w) => w.x >= edges[k] - 3 && w.x < edges[k + 1] - 3)
          .map((w) => w.text.trim())
          .join(" ")
          .trim();
      });

      let printed: Pick<AdRow, "item" | "grade" | "condition">;
      if (columns.dairy) {
        printed = {
          item: [...new Set([text.Commodity, text.Type])].filter(Boolean).join(", "),
          grade: pageGrade,
          condition: "",
        };
        unit = text["Pack Size"] ?? "";
      } else {
        printed = {
          item: text.Item ?? "",
          grade: labels
            .filter((l) => !["Section", "Price Unit", "Item", "Condition"].includes(l.name))
            .map((l) => text[l.name])
            .filter(Boolean)
            .join(", "),
          condition: text.Condition ?? "",
        };
        if (text["Price Unit"] && step <= LINE_STEP * 2) unit = text["Price Unit"];
      }

      if (numbers.length && printed.item) {
        const pair = (k: number): AdPrice | null => {
          const inColumn = (x: number, w: PdfWord) => w.x > x - 14 && w.x < x + 34;
          const stores = numbers.find((w) => !w.text.includes(".") && inColumn(storesAt[k], w));
          const price = numbers.find((w) => w.text.includes(".") && inColumn(priceAt[k], w));
          return stores && price
            ? { stores: toNumber(stores.text), price: toNumber(price.text) }
            : null;
        };
        row = { unit, ...printed, now: pair(0), lastWeek: pair(1), lastYear: pair(2) };
        rows.push(row);
      } else if (row && !numbers.length && step <= LINE_STEP && !columns.dairy) {
        // The rest of a name that did not fit on its line.
        row.item = join(row.item, printed.item);
        row.grade = join(row.grade, printed.grade);
        row.condition = join(row.condition, printed.condition);
      } else {
        row = null; // the table has ended: a note or the next heading
      }
    }
  }
  return { from: isoDay(period[1]), to: isoDay(period[2]), outlets, rows };
}
