/**
 * Draws every icon of the site: a white M on the green of the site. Run it again after changing
 * the mark: node_modules/.bin/tsx scripts/icons.tsx
 */
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { SITE } from "../src/lib/site";

const root = join(__dirname, "..");
const svg = (inner: ReactNode) =>
  `${renderToStaticMarkup(
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label={SITE.name}>
      {inner}
    </svg>,
  )}\n`;

const GREEN = "#1d5c34";
const M = <path d="M112 392V120H186L256 272L326 120H400V392H332V226L276 344H236L180 226V392Z" fill="#fff" />;

const mark = svg(
  <>
    <rect width="512" height="512" rx="84" fill={GREEN} />
    {M}
  </>,
);
/** Phones cut their own corners, so the color runs to the edge. */
const square = svg(
  <>
    <rect width="512" height="512" fill={GREEN} />
    {M}
  </>,
);
/** Android may cut a circle out of it: the letter keeps to the middle. */
const maskable = svg(
  <>
    <rect width="512" height="512" fill={GREEN} />
    <g transform="translate(51 51) scale(.8)">{M}</g>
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
  await save("src/app/favicon.ico", ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(mark, size) })))));
}

main();
