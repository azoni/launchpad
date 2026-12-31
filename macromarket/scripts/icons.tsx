/**
 * Draws every icon of the site from the mark in components/site/Logo.tsx. Run it again after
 * changing the mark: node_modules/.bin/tsx scripts/icons.tsx
 */
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { MarkBars, MarkCent, MarkGround, MarkShape } from "../src/components/site/Logo";
import { SITE } from "../src/lib/site";

const root = join(__dirname, "..");
const svg = (inner: ReactNode) =>
  `${renderToStaticMarkup(
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label={SITE.name}>
      {inner}
    </svg>,
  )}\n`;

const mark = svg(<MarkShape />);
/** Phones cut their own corners, so the colors run to the edge. */
const square = svg(
  <>
    <MarkGround square />
    <MarkCent />
    <MarkBars />
  </>,
);
/** Android may cut a circle out of it: sign and bars keep to the middle. */
const maskable = svg(
  <>
    <MarkGround square />
    <g transform="translate(51 67) scale(.8)">
      <MarkCent />
    </g>
    <g transform="translate(90 116) scale(.65)">
      <MarkBars />
    </g>
  </>,
);
/** In a browser tab the bars would only be a grey smear. */
const small = svg(
  <>
    <MarkGround />
    <MarkCent />
  </>,
);

const png = (source: string, size: number) => sharp(Buffer.from(source), { density: 288 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

/** An .ico file is a list of pictures; PNG is allowed inside. */
function ico(pictures: { size: number; data: Buffer }[]): Buffer {
  const head = Buffer.alloc(6 + 16 * pictures.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pictures.length, 4);
  let offset = head.length;
  pictures.forEach(({ size, data }, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(size, at);
    head.writeUInt8(size, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(data.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...pictures.map((p) => p.data)]);
}

async function main() {
  const save = (path: string, data: string | Buffer) => writeFile(join(root, path), data);
  await save("src/app/icon.svg", mark);
  await save("src/app/apple-icon.png", await png(square, 180));
  await save("public/icon-192.png", await png(mark, 192));
  await save("public/icon-512.png", await png(mark, 512));
  await save("public/icon-maskable-512.png", await png(maskable, 512));
  await save("src/app/favicon.ico", ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(size < 48 ? small : mark, size) })))));
}

main();
