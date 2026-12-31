/**
 * Reads the letter widths out of the shelf-tag font, so that text drawn into pictures and onto
 * packages can be measured before it is drawn. Run after changing the font file:
 *   node scripts/font-widths.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";

const file = readFileSync("src/assets/fonts/ArchivoTag-Black.ttf");
const tables = {};
for (let i = 0; i < file.readUInt16BE(4); i++) {
  const at = 12 + i * 16;
  tables[file.toString("latin1", at, at + 4)] = file.readUInt32BE(at + 8);
}
const unitsPerEm = file.readUInt16BE(tables.head + 18);
const metrics = file.readUInt16BE(tables.hhea + 34);
const advance = (glyph) => file.readUInt16BE(tables.hmtx + 4 * Math.min(glyph, metrics - 1));

function glyphOf(code) {
  const cmap = tables.cmap;
  for (let i = 0; i < file.readUInt16BE(cmap + 2); i++) {
    const sub = cmap + file.readUInt32BE(cmap + 4 + i * 8 + 4);
    if (file.readUInt16BE(sub) !== 4) continue;
    const segs = file.readUInt16BE(sub + 6) / 2;
    for (let s = 0; s < segs; s++) {
      const end = file.readUInt16BE(sub + 14 + s * 2);
      if (code > end) continue;
      const start = file.readUInt16BE(sub + 16 + segs * 2 + s * 2);
      if (code < start) return 0;
      const delta = file.readUInt16BE(sub + 16 + segs * 4 + s * 2);
      const at = sub + 16 + segs * 6 + s * 2;
      const range = file.readUInt16BE(at);
      if (range === 0) return (code + delta) & 0xffff;
      const g = file.readUInt16BE(at + range + (code - start) * 2);
      return g === 0 ? 0 : (g + delta) & 0xffff;
    }
  }
  return 0;
}

const letters = [];
for (let c = 32; c < 127; c++) letters.push(String.fromCharCode(c));
letters.push(..."¢é’‘“”…–&½¼¾");
const widths = {};
for (const l of new Set(letters)) {
  const g = glyphOf(l.codePointAt(0));
  if (g) widths[l] = Math.round((advance(g) * 1000) / unitsPerEm);
}
writeFileSync("src/components/pack/letterWidths.json", `${JSON.stringify(widths)}\n`);
console.log(Object.keys(widths).length, "letters,", unitsPerEm, "units per em");
