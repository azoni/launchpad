import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cloneElement, Fragment, isValidElement, type ReactNode } from "react";
import { ImageResponse } from "next/og";
import { fitLine, fitText } from "@/components/pack/measure";
import { fitLabel, type PackProps } from "@/components/pack/Pack";
import { LABELS, PACK_COLORS, PackShape } from "@/components/pack/shapes";
import { MarkShape } from "@/components/site/Logo";
import type { ShelfItem } from "@/components/shelf/Shelf";
import { unitPrice } from "@/lib/format";
import { SITE } from "@/lib/site";

/**
 * Pictures of the shelf for link previews, feeds and pins. The renderer knows flexbox only and
 * draws no text inside an SVG, so the names on the packages are laid over the drawings.
 */

export const CARD = { width: 1200, height: 630 };
/** Pinterest */
export const PIN = { width: 1000, height: 1500 };
/** Instagram */
export const POST = { width: 1080, height: 1350 };

const font = (file: string) => readFile(join(process.cwd(), "src/assets/fonts", file));

/** Read once per server, then kept. */
let fonts: Promise<{ name: string; data: Buffer; weight: 500 | 700 | 900; style: "normal" }[]> | null = null;
function loadFonts() {
  fonts ??= Promise.all([font("ArchivoTag-Black.ttf"), font("PublicSans-Medium.ttf"), font("PublicSans-Bold.ttf")]).then(([tag, medium, bold]) => [
    { name: "Tag", data: tag, weight: 900 as const, style: "normal" as const },
    { name: "Public", data: medium, weight: 500 as const, style: "normal" as const },
    { name: "Public", data: bold, weight: 700 as const, style: "normal" as const },
  ]);
  return fonts;
}

/** A photo from public/photos, the way the renderer takes it. */
export const loadPhoto = async (file: string) => `data:image/jpeg;base64,${(await readFile(join(process.cwd(), "public/photos", file))).toString("base64")}`;

/** The renderer wants plain SVG elements: call every component until only those are left. */
function plain(node: ReactNode): ReactNode {
  if (Array.isArray(node)) return node.map(plain);
  if (!isValidElement<{ children?: ReactNode }>(node)) return node;
  const type: unknown = node.type;
  if (typeof type === "function") return plain(type(node.props) as ReactNode);
  if (type === Fragment) return plain(node.props.children);
  return node.props.children === undefined ? node : cloneElement(node, {}, plain(node.props.children));
}

/** A drawn package, `width` pixels wide, standing on its bottom edge. */
export function OgPack({ kind, color, label, width }: PackProps & { width: number }) {
  const box = LABELS[kind];
  const k = width / 200;
  const { lines, size } = fitLabel(label, box.w, box.h, box.max);
  const boxes = kind === "cartons" ? [box, { ...box, x: box.x - 74 }] : [box];
  return (
    <div style={{ display: "flex", position: "relative", width, height: 240 * k }}>
      <svg viewBox="0 0 200 240" width={width} height={240 * k} style={{ position: "absolute", left: 0, top: 0 }}>
        {plain(<PackShape kind={kind} color={PACK_COLORS[color]} />)}
      </svg>
      {boxes.map((b) => (
        <div
          key={b.x}
          style={{
            position: "absolute",
            left: (b.x - 8) * k,
            top: b.y * k,
            width: (b.w + 16) * k,
            height: b.h * k,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "Tag",
            fontSize: size * k,
            lineHeight: 0.92,
            color: b.ink,
          }}
        >
          {lines.map((line) => (
            <div key={line} style={{ display: "flex", whiteSpace: "nowrap" }}>
              {line}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function OgLogo({ size = 56, light = true }: { size?: number; light?: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <svg viewBox="0 0 512 512" width={size} height={size}>
        {plain(<MarkShape />)}
      </svg>
      <div style={{ display: "flex", marginLeft: size * 0.26, fontFamily: "Tag", fontSize: size * 0.74, color: light ? "#fff" : "#000" }}>{SITE.name}</div>
    </div>
  );
}

export type OgItem = Pick<ShelfItem, "pack" | "name" | "price" | "priceNote"> & { cents: number };

/** Packages that fill the whole height of their box; the others are low and may stand wider. */
const TALL = new Set<PackProps["kind"]>(["tub", "pouch", "cartons", "jar", "box", "pasta", "jug", "frozen", "beans", "rice", "jerky", "chips"]);

/** The tag under a package. */
function OgTag({ item, width, k = 1 }: { item: OgItem; width: number; k?: number }) {
  const orange = Math.round(width * 0.47);
  const pad = 11 * k;
  const unit = unitPrice(item.cents);
  return (
    <div style={{ display: "flex", flexDirection: "column", width, height: 172 * k, background: "#fff", borderRadius: 5 * k, overflow: "hidden" }}>
      <div style={{ display: "flex", height: 62 * k, padding: `${9 * k}px ${pad}px`, fontSize: 19.5 * k, lineHeight: 1.16, fontWeight: 700, overflow: "hidden" }}>
        {shorten(item.name, (width / k - 24) / 5.7)}
      </div>
      <div style={{ display: "flex", flex: 1 }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: orange, background: "#ffa61a", padding: `${12 * k}px ${pad}px` }}>
          <div style={{ display: "flex", fontFamily: "Tag", fontSize: fitLine(unit, orange - 2 * pad, 54 * k), lineHeight: 0.86 }}>{unit}</div>
          <div style={{ display: "flex", fontSize: 15 * k, lineHeight: 1.1 }}>10 g of protein</div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: width - orange,
            borderTop: `${2 * k}px solid #000`,
            padding: `${10 * k}px ${pad}px ${12 * k}px`,
          }}
        >
          <div style={{ display: "flex", fontFamily: "Tag", fontSize: fitLine(item.price, width - orange - 2 * pad, 44 * k), lineHeight: 0.92 }}>{item.price}</div>
          <div style={{ display: "flex", fontSize: 15 * k, lineHeight: 1.1 }}>{item.priceNote.replace(/,.*/, "").replace("maker's list price", "list price")}</div>
        </div>
      </div>
    </div>
  );
}

/** cut after a whole word */
function shorten(text: string, letters: number): string {
  if (text.length <= letters) return text;
  return `${text.slice(0, letters - 1).replace(/[\s,]+\S*$/, "")}…`;
}

/** Packages standing on the black rail, a tag under each. */
export function OgShelf({ items, width, height, k = 1 }: { items: OgItem[]; width: number; height: number; k?: number }) {
  const cell = width / items.length;
  const pack = (kind: PackProps["kind"]) => Math.min(cell * 0.9, TALL.has(kind) ? height / 1.2 : height / 0.72);
  return (
    <div style={{ display: "flex", flexDirection: "column", width }}>
      <div style={{ display: "flex", alignItems: "flex-end", height }}>
        {items.map((i) => (
          <div key={i.name} style={{ display: "flex", width: cell, justifyContent: "center" }}>
            <OgPack {...i.pack} width={pack(i.pack.kind)} />
          </div>
        ))}
      </div>
      <div style={{ display: "flex", background: "#000", padding: `${14 * k}px 0 ${18 * k}px` }}>
        {items.map((i) => (
          <div key={i.name} style={{ display: "flex", width: cell, justifyContent: "center" }}>
            <OgTag item={i} width={cell - 12 * k} k={k} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** The site's black bar. */
export function OgBar({ note, height = 78, pad = 44 }: { note?: string; height?: number; pad?: number }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height, background: "#000", color: "#fff", padding: `0 ${pad}px` }}>
      <OgLogo size={height * 0.68} />
      {note && <div style={{ display: "flex", fontSize: height * 0.33 }}>{note}</div>}
    </div>
  );
}

/** "32 oz" stays on one line */
const together = (text: string) => text.replace(/(\d) (oz|lb|g|grams|ct)\b/g, "$1\u00a0$2");

export function Headline({ text, width, height, max, lineHeight = 0.95 }: { text: string; width: number; height: number; max: number; lineHeight?: number }) {
  const { size, lines } = fitText(together(text), { width, height, max, lineHeight });
  return (
    <div style={{ display: "flex", flexDirection: "column", fontFamily: "Tag", fontSize: size, lineHeight }}>
      {lines.map((line) => (
        <div key={line} style={{ display: "flex", whiteSpace: "nowrap" }}>
          {line}
        </div>
      ))}
    </div>
  );
}

/** Headline above, shelf below: categories, lists, the week, the site itself. */
export function ShelfCard({ title, note, items }: { title: string; note?: string; items: OgItem[] }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", background: "#fff", color: "#000", fontFamily: "Public" }}>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <OgBar note={note} />
        <div style={{ display: "flex", padding: "24px 44px 0" }}>
          <Headline text={title} width={1112} height={104} max={104} />
        </div>
      </div>
      <OgShelf items={items} width={1200} height={206} />
    </div>
  );
}

/** One product with a big tag. Without a price the orange block says what a good one would be. */
export function ProductCard({
  name,
  detail,
  pack,
  figure,
  figureNote,
  price,
  priceNote,
}: {
  name: string;
  detail?: string;
  pack: PackProps;
  figure: string;
  figureNote: string;
  price?: string;
  priceNote: string;
}) {
  const large = fitLine(figure, 330, 150);
  return (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", background: "#fff", color: "#000", fontFamily: "Public" }}>
      <OgBar />
      <div style={{ display: "flex", flex: 1, justifyContent: "space-between", alignItems: "flex-end", padding: "0 56px 0 44px" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 760, height: 330 }}>
          <Headline text={name} width={760} height={detail ? 236 : 290} max={118} />
          {detail && <div style={{ display: "flex", marginTop: 16, fontSize: 28, color: "#454c53" }}>{detail}</div>}
        </div>
        <OgPack {...pack} width={TALL.has(pack.kind) ? 270 : 310} />
      </div>
      <div style={{ display: "flex", background: "#000", padding: "18px 44px 26px" }}>
        <div style={{ display: "flex", width: "100%", height: 172, background: "#fff", borderRadius: 6, overflow: "hidden" }}>
          <div style={{ display: "flex", width: 570, alignItems: "center", background: "#ffa61a", padding: "0 26px" }}>
            <div style={{ display: "flex", fontFamily: "Tag", fontSize: large, lineHeight: 0.8, paddingTop: large * 0.07 }}>{figure}</div>
            <div style={{ display: "flex", marginLeft: 24, fontSize: 28, lineHeight: 1.15, fontWeight: 700, flex: 1 }}>{figureNote}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", flex: 1, padding: "0 28px" }}>
            {price && <div style={{ display: "flex", fontFamily: "Tag", fontSize: 72, lineHeight: 0.92 }}>{price}</div>}
            <div style={{ display: "flex", marginTop: price ? 8 : 0, fontSize: price ? 25 : 27, lineHeight: 1.2 }}>{priceNote}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Two products, one question. */
export function CompareCard({ items }: { items: [OgItem, OgItem] }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", background: "#fff", color: "#000", fontFamily: "Public" }}>
      <OgBar note="what 10 grams of protein cost" />
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "flex-end", height: 290 }}>
          {items.map((i) => (
            <div key={i.name} style={{ display: "flex", width: 600, justifyContent: "center" }}>
              <OgPack {...i.pack} width={TALL.has(i.pack.kind) ? 236 : 300} />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", background: "#000", padding: "18px 0 24px" }}>
          {items.map((i) => (
            <div key={i.name} style={{ display: "flex", width: 600, justifyContent: "center" }}>
              <div style={{ display: "flex", flexDirection: "column", width: 556, height: 214, background: "#fff", borderRadius: 6, overflow: "hidden" }}>
                <div style={{ display: "flex", height: 74, alignItems: "center", padding: "0 20px", fontSize: i.name.length > 44 ? 24 : 29, lineHeight: 1.1, fontWeight: 700 }}>{shorten(i.name, 74)}</div>
                <div style={{ display: "flex", flex: 1 }}>
                  <div style={{ display: "flex", width: 280, alignItems: "center", background: "#ffa61a", padding: "10px 20px 0", fontFamily: "Tag", fontSize: fitLine(unitPrice(i.cents), 240, 124), lineHeight: 0.8 }}>
                    {unitPrice(i.cents)}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", flex: 1, borderTop: "2px solid #000", padding: "0 20px" }}>
                    <div style={{ display: "flex", fontFamily: "Tag", fontSize: 62, lineHeight: 0.92 }}>{i.price}</div>
                    <div style={{ display: "flex", marginTop: 6, fontSize: 22 }}>{i.priceNote}</div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** A guide or a page: the headline, and what it is about standing on the rail. */
export function ArticleCard({ title, packs }: { title: string; packs: PackProps[] }) {
  const shown = packs.slice(0, 3);
  const width = shown.length === 1 ? 330 : shown.length === 2 ? 236 : 186;
  const room = 1200 - 88 - shown.length * width - (shown.length - 1) * 12 - 40;
  return (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", background: "#fff", color: "#000", fontFamily: "Public" }}>
      <OgBar />
      <div style={{ display: "flex", flex: 1, justifyContent: "space-between", padding: "0 44px" }}>
        <div style={{ display: "flex", alignItems: "center", width: room }}>
          <Headline text={title} width={room} height={400} max={118} />
        </div>
        <div style={{ display: "flex", alignItems: "flex-end" }}>
          {shown.map((p, i) => (
            <div key={i} style={{ display: "flex", marginLeft: i ? 12 : 0 }}>
              <OgPack {...p} width={width} />
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", height: 40, background: "#000" }} />
    </div>
  );
}

const OgPhoto = ({ src, width, height }: { src: string; width: number; height: number }) => (
  // eslint-disable-next-line @next/next/no-img-element -- drawn into a picture on the server, never sent to a browser
  <img src={src} width={width} height={height} style={{ objectFit: "cover" }} alt="" />
);

/** A guide with a photo of its own: the photo, and the headline beside it. */
export function PhotoCard({ title, photo }: { title: string; photo: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: "#fff", color: "#000", fontFamily: "Public" }}>
      <OgBar />
      <div style={{ display: "flex", flex: 1 }}>
        <OgPhoto src={photo} width={752} height={552} />
        <div style={{ display: "flex", alignItems: "center", width: 448, padding: "0 36px" }}>
          <Headline text={title} width={376} height={480} max={96} />
        </div>
      </div>
    </div>
  );
}

/**
 * A tall picture for Pinterest and Instagram: a question or a claim, and the shelf that answers it.
 * Up to three things stand in one row, more of them in two.
 */
export function Poster({ size, title, items, note }: { size: { width: number; height: number }; title: string; items: OgItem[]; note: string }) {
  const { width, height } = size;
  const perRow = items.length <= 3 ? items.length : Math.ceil(items.length / 2);
  const rows = items.length <= 3 ? [items] : [items.slice(0, perRow), items.slice(perRow)];
  const bar = 104;
  const foot = 74;
  const k = Math.min(1.75, (width / perRow / 240) * (rows.length > 1 ? 0.96 : 1.02));
  const free = height - bar - foot - rows.length * 204 * k;
  // Low packages (a tray, a carton of eggs) leave more room for the headline.
  const tallest = Math.max(...items.map((i) => (TALL.has(i.pack.kind) ? 1.2 : 0.72))) * (width / perRow) * 0.9;
  const packs = rows.length > 1 ? (free - height * 0.2) / 2 : Math.min(free - height * 0.3, tallest + 24);
  const head = free - rows.length * packs;
  return (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", background: "#fff", color: "#000", fontFamily: "Public" }}>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <OgBar height={bar} pad={48} />
        <div style={{ display: "flex", alignItems: "center", height: head, padding: "0 48px" }}>
          <Headline text={title} width={width - 96} height={head - 44} max={190} lineHeight={0.93} />
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        {rows.map((row, i) => (
          <OgShelf key={i} items={row} width={width} height={packs} k={k} />
        ))}
        <div style={{ display: "flex", alignItems: "center", height: foot, padding: "0 48px", fontSize: 25, color: "#454c53" }}>{note}</div>
      </div>
    </div>
  );
}

export interface Label {
  name: string;
  note?: string;
  /** the price in the orange block; without any the text takes the whole label */
  price?: string;
  /** a figure that is not a price stands there in black on white */
  figure?: string;
}

/** Letters that fit into a width, for the text face: a little over half an em each. */
const fitName = (text: string, width: number, max: number) => Math.min(max, width / (text.length * 0.545));

/**
 * A tall picture of a short table: shelf labels stacked on black, the price of each in orange.
 * `head` says what the prices stand for. A photo may stand above it.
 */
export function LabelPoster({ size, title, head, labels, note, photo }: { size: { width: number; height: number }; title: string; head?: string; labels: Label[]; note: string; photo?: string }) {
  const { width, height } = size;
  const bar = 104;
  const foot = 74;
  const picture = photo ? Math.round(width * 0.62) : 0;
  const top = height * (photo ? 0.15 : labels.length > 7 ? 0.2 : 0.235);
  const line = head ? 46 : 0;
  const gap = 12;
  const pad = 16;
  const row = Math.min(178, (height - bar - picture - foot - top - line - 2 * pad + gap) / labels.length - gap);
  const priced = labels.some((l) => l.price ?? l.figure);
  const orange = priced ? 272 : 0;
  const room = width - 2 * pad - orange - 52;
  return (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", background: "#fff", color: "#000", fontFamily: "Public" }}>
      <OgBar height={bar} pad={48} />
      {photo && <OgPhoto src={photo} width={width} height={picture} />}
      <div style={{ display: "flex", flex: 1, alignItems: "center", padding: "0 48px" }}>
        <Headline text={title} width={width - 96} height={top - 40} max={150} lineHeight={0.93} />
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        {head && (
          <div style={{ display: "flex", justifyContent: "flex-end", height: line }}>
            <div style={{ display: "flex", width: orange + pad - 22, fontSize: 25, fontWeight: 700, whiteSpace: "nowrap" }}>{head}</div>
          </div>
        )}
        <div style={{ display: "flex", flexDirection: "column", background: "#000", padding: pad }}>
          {labels.map((l, i) => (
            <div key={i} style={{ display: "flex", height: row, marginTop: i ? gap : 0, background: "#fff", borderRadius: 6, overflow: "hidden" }}>
              <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: width - 2 * pad - orange, padding: "0 26px" }}>
                <div style={{ display: "flex", fontSize: fitName(l.name, room, Math.min(46, row * 0.37)), lineHeight: 1.12, fontWeight: 700, whiteSpace: "nowrap" }}>{l.name}</div>
                {l.note && (
                  <div style={{ display: "flex", marginTop: 4, fontSize: fitName(l.note, room, Math.min(31, row * 0.27)), lineHeight: 1.15, color: "#454c53", whiteSpace: "nowrap" }}>{l.note}</div>
                )}
              </div>
              {(l.price ?? l.figure) && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    width: orange,
                    padding: `${row * 0.05}px 22px 0`,
                    background: l.price ? "#ffa61a" : "#fff",
                    borderLeft: l.price ? "0 solid #000" : "3px solid #000",
                    fontFamily: "Tag",
                    fontSize: fitLine((l.price ?? l.figure)!, orange - 44, Math.min(98, row * 0.74)),
                    lineHeight: 0.8,
                  }}
                >
                  {l.price ?? l.figure}
                </div>
              )}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", height: foot, padding: "0 48px", fontSize: 25, color: "#454c53" }}>{note}</div>
      </div>
    </div>
  );
}

export async function draw(card: ReactNode, size: { width: number; height: number } = CARD): Promise<ImageResponse> {
  return new ImageResponse(card as React.ReactElement, { ...size, fonts: await loadFonts() });
}
