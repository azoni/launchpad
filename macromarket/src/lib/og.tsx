import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { CSSProperties, ReactElement, ReactNode } from "react";
import { ImageResponse } from "next/og";
import { cutLine, fitLine, fitText, lineWidth } from "@/lib/measure";
import { photoJpeg, type Photo } from "@/lib/photos";
import { SITE } from "@/lib/site";

/**
 * Pictures for link previews, feeds and pins: a photo of the food, a headline, and what it costs.
 * The renderer knows flexbox only and cannot fit text into a box, so text is measured first.
 */

export const CARD = { width: 1200, height: 630 };
/** Pinterest */
export const PIN = { width: 1000, height: 1500 };
/** Instagram */
export const POST = { width: 1080, height: 1350 };

const INK = "#1f1f1f";
const SOFT = "#5b5b55";
const LINE = "#e2e2dc";
const GREEN = "#1d5c34";
const GREEN_SOFT = "#e8f1ea";

const font = (file: string) => readFile(join(process.cwd(), "src/assets/fonts", file));

/** Read once per server, then kept. */
let fonts: Promise<{ name: string; data: Buffer; weight: 500 | 700; style: "normal" }[]> | null = null;
function loadFonts() {
  fonts ??= Promise.all([font("PublicSans-Medium.ttf"), font("PublicSans-Bold.ttf")]).then(([medium, bold]) => [
    { name: "Public", data: medium, weight: 500 as const, style: "normal" as const },
    { name: "Public", data: bold, weight: 700 as const, style: "normal" as const },
  ]);
  return fonts;
}

async function fetched(url: string): Promise<Buffer> {
  const answer = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!answer.ok) throw new Error(`${answer.status} from ${url}`);
  return Buffer.from(await answer.arrayBuffer());
}

/**
 * A photo the way the renderer takes it. Null when it cannot be had: the picture is then made without.
 * `scale` below 1 makes the file smaller: some chat apps show no picture of more than 600 KB.
 */
export async function loadPhoto(photo: Photo | null | undefined, { width, height }: { width: number; height: number }, scale = 1): Promise<string | null> {
  if (!photo) return null;
  try {
    const data = photo.id.startsWith("/") ? await readFile(join(process.cwd(), "public", photo.id)) : await fetched(photoJpeg(photo, width * scale, height * scale));
    return `data:image/jpeg;base64,${data.toString("base64")}`;
  } catch (error) {
    console.error(`photo ${photo.id}:`, error);
    return null;
  }
}

/** One line of a table: what it is, something about it, and its price or another figure. */
export interface Row {
  name: string;
  note?: string;
  value?: string;
}

const column: CSSProperties = { display: "flex", flexDirection: "column" };
const between: CSSProperties = { display: "flex", justifyContent: "space-between", alignItems: "center" };
const sheet: CSSProperties = { display: "flex", width: "100%", height: "100%", background: "#fff", color: INK, fontFamily: "Public", fontWeight: 500 };

const Word = ({ size = 36 }: { size?: number }) => (
  <div style={{ display: "flex", fontWeight: 700, fontSize: size, lineHeight: 1, letterSpacing: "-0.035em", color: GREEN }}>{SITE.name}</div>
);

const Picture = ({ src, width, height }: { src: string; width: number; height: number }) => (
  // eslint-disable-next-line @next/next/no-img-element -- drawn into a picture on the server, never sent to a browser
  <img src={src} width={width} height={height} style={{ objectFit: "cover" }} alt="" />
);

/** "32 oz" stays on one line */
const together = (text: string) => text.replace(/(\d) (oz|lb|g|grams|ct)\b/g, "$1\u00a0$2");

function Headline({ text, width, height, max }: { text: string; width: number; height: number; max: number }) {
  const lineHeight = 1.08;
  const { size, lines } = fitText(together(text), { width, height, max, lineHeight });
  return (
    <div style={{ ...column, fontWeight: 700, fontSize: size, lineHeight, letterSpacing: "-0.02em" }}>
      {lines.map((line) => (
        <div key={line} style={{ display: "flex", whiteSpace: "nowrap" }}>
          {line}
        </div>
      ))}
    </div>
  );
}

/** Rows with thin lines between them. All names stand in one size; one that is far too long is cut. */
function Table({ rows, head, width, row, name, value }: { rows: Row[]; head?: string; width: number; row: number; name: number; value: number }) {
  const right = Math.max(0, ...rows.map((r) => (r.value ? lineWidth(r.value) * value : 0)));
  const room = width - (right ? right + 28 : 0);
  const size = Math.max(name * 0.78, Math.min(...rows.map((r) => fitLine(r.name, room, name))));
  const small = Math.max(name * 0.6, Math.min(size * 0.74, ...rows.map((r) => (r.note ? fitLine(r.note, room, name) : name))));
  return (
    <div style={{ ...column, width }}>
      {head && <div style={{ display: "flex", justifyContent: "flex-end", height: HEAD, fontSize: 25, lineHeight: 1, color: SOFT }}>{head}</div>}
      {rows.map((r) => (
        <div key={r.name} style={{ ...between, height: row, borderTop: `2px solid ${LINE}` }}>
          <div style={column}>
            <div style={{ display: "flex", whiteSpace: "nowrap", fontSize: size, lineHeight: 1.2 }}>{cutLine(r.name, room, size)}</div>
            {r.note && <div style={{ display: "flex", whiteSpace: "nowrap", marginTop: 2, fontSize: small, lineHeight: 1.2, color: SOFT }}>{cutLine(r.note, room, small)}</div>}
          </div>
          {r.value && <div style={{ display: "flex", whiteSpace: "nowrap", fontWeight: 700, fontSize: value, lineHeight: 1, letterSpacing: "-0.02em" }}>{r.value}</div>}
        </div>
      ))}
    </div>
  );
}

/** The photo beside a list or a product. */
export const BESIDE = { width: 470, height: CARD.height };
/** The photo beside a headline alone. */
export const BESIDE_TITLE = { width: 500, height: CARD.height };

const PAD = 56;
const roomBeside = (photo: string | null, { width }: { width: number }) => CARD.width - (photo ? width : 0) - 2 * PAD;

/** The text on the left, the photo on the right. */
function Split({ photo, size, children }: { photo: string | null; size: { width: number; height: number }; children: ReactNode }) {
  return (
    <div style={sheet}>
      <div style={{ ...column, justifyContent: "space-between", width: CARD.width - (photo ? size.width : 0), padding: `50px ${PAD}px 48px` }}>{children}</div>
      {photo && <Picture src={photo} {...size} />}
    </div>
  );
}

/** Headline above, prices below: aisles, lists, the week, the site itself. */
export function ListCard({ title, note, rows, photo }: { title: string; note: string; rows: Row[]; photo: string | null }) {
  const room = roomBeside(photo, BESIDE);
  return (
    <Split photo={photo} size={BESIDE}>
      <Word />
      <Headline text={title} width={room} height={136} max={62} />
      <div style={column}>
        <Table rows={rows.map(({ name, value }) => ({ name, value }))} width={room} row={64} name={32} value={38} />
        <div style={{ display: "flex", paddingTop: 16, borderTop: `2px solid ${LINE}`, fontSize: 24, lineHeight: 1, color: SOFT }}>{note}</div>
      </div>
    </Split>
  );
}

/** One product with its price, or with the price that would be a good one. */
export function ProductCard({ name, detail, figure, figureNote, small, photo }: { name: string; detail?: string; figure: string; figureNote: string; small: string; photo: string | null }) {
  const words = (width: number) => (
    <div style={column}>
      <Headline text={name} width={width} height={photo ? 134 : 270} max={photo ? 60 : 68} />
      {detail && <div style={{ display: "flex", marginTop: 14, fontSize: 27, lineHeight: 1.25, color: SOFT }}>{detail}</div>}
    </div>
  );
  const price = (width: number) => (
    <div style={{ ...column, width }}>
      <div style={{ display: "flex", fontWeight: 700, fontSize: fitLine(figure, width, 136), lineHeight: 0.95, letterSpacing: "-0.03em" }}>{figure}</div>
      <div style={{ display: "flex", marginTop: 12, fontSize: 32, lineHeight: 1.2 }}>{figureNote}</div>
      <div style={{ display: "flex", marginTop: 12, fontSize: 25, lineHeight: 1.3, color: SOFT }}>{small}</div>
    </div>
  );
  if (photo) {
    const room = roomBeside(photo, BESIDE);
    return (
      <Split photo={photo} size={BESIDE}>
        <Word />
        {words(room)}
        {price(room)}
      </Split>
    );
  }
  return (
    <div style={sheet}>
      <div style={{ ...column, justifyContent: "space-between", width: 740, padding: `50px 40px 48px ${PAD}px` }}>
        <Word />
        {words(644)}
        <div style={{ display: "flex", height: 36 }} />
      </div>
      <div style={{ ...column, justifyContent: "center", width: 460, padding: "0 44px", background: GREEN_SOFT }}>{price(372)}</div>
    </div>
  );
}

/** One of the two photos above a comparison. */
export const HALF = { width: CARD.width / 2 - 3, height: 270 };
const PAIR_NOTE = "what 10 grams of protein cost";

/** Two products side by side. */
export function PairCard({ items, photos }: { items: Row[]; photos: string[] }) {
  const pictured = photos.length === 2;
  const pad = pictured ? 40 : PAD;
  const width = CARD.width / 2;
  const foot = (
    <div style={{ ...between, padding: `0 ${pad}px` }}>
      <Word />
      <div style={{ display: "flex", fontSize: 26, color: SOFT }}>{PAIR_NOTE}</div>
    </div>
  );
  return (
    <div style={{ ...sheet, ...column, justifyContent: "space-between", padding: pictured ? "0 0 34px" : "50px 0" }}>
      {pictured ? (
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          {photos.map((src, i) => (
            <Picture key={i} src={src} {...HALF} />
          ))}
        </div>
      ) : (
        foot
      )}
      <div style={{ display: "flex" }}>
        {items.map((item, i) => (
          <div key={item.name} style={{ ...column, justifyContent: "space-between", width, height: pictured ? 236 : 420, padding: `0 ${pad}px`, borderLeft: `${i && !pictured ? 2 : 0}px solid ${LINE}` }}>
            <Headline text={item.name} width={width - 2 * pad} height={pictured ? 76 : 160} max={pictured ? 34 : 48} />
            <div style={column}>
              <div style={{ display: "flex", fontWeight: 700, fontSize: pictured ? 88 : 124, lineHeight: 1, letterSpacing: "-0.03em" }}>{item.value}</div>
              {item.note && <div style={{ display: "flex", marginTop: 8, fontSize: 25, lineHeight: 1.2, color: SOFT }}>{item.note}</div>}
            </div>
          </div>
        ))}
      </div>
      {pictured && foot}
    </div>
  );
}

/** A guide or a page: the headline and its photo. */
export function TitleCard({ title, photo }: { title: string; photo: string | null }) {
  return (
    <Split photo={photo} size={BESIDE_TITLE}>
      <Word />
      <Headline text={title} width={roomBeside(photo, BESIDE_TITLE)} height={410} max={photo ? 66 : 92} />
      <div style={{ display: "flex", height: 36 }} />
    </Split>
  );
}

const HEAD = 40;
const FOOT = 92;

/** How a tall picture is divided: the rows take what they need, the photo gets the rest. */
export function posterCut({ width, height }: { width: number; height: number }, rows: number, head: boolean, photos: number) {
  const row = rows > 7 ? 86 : rows > 5 ? 100 : rows > 3 ? 120 : 150;
  const title = Math.round(height * 0.15);
  const rest = height - FOOT - rows * row - (head ? HEAD : 0) - title - 74;
  return { row, title, photo: { width: photos === 2 ? width / 2 - 2 : width, height: Math.min(rest, Math.round(width * 0.95)) } };
}

/** A tall picture for Pinterest and Instagram: photo, headline, and a short table. */
export function Poster({ size, title, head, rows, note, photos }: { size: { width: number; height: number }; title: string; head?: string; rows: Row[]; note: string; photos: string[] }) {
  const room = size.width - 2 * PAD;
  const cut = posterCut(size, rows.length, Boolean(head), photos.length);
  const many = rows.length > 5;
  return (
    <div style={{ ...sheet, ...column }}>
      {photos.length > 0 && (
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          {photos.map((src, i) => (
            <Picture key={i} src={src} {...cut.photo} />
          ))}
        </div>
      )}
      <div style={{ ...column, flex: 1, justifyContent: "space-between", padding: `36px ${PAD}px 0` }}>
        <Headline text={title} width={room} height={photos.length ? cut.title : size.height * 0.4} max={photos.length ? 84 : 128} />
        <Table rows={rows} head={head} width={room} row={cut.row} name={many ? 38 : 42} value={many ? 50 : 58} />
      </div>
      <div style={{ ...between, height: FOOT, margin: `0 ${PAD}px`, borderTop: `2px solid ${LINE}` }}>
        <div style={{ display: "flex", width: room - 230, fontSize: 21, lineHeight: 1.25, color: SOFT }}>{note}</div>
        <Word size={34} />
      </div>
    </div>
  );
}

export async function draw(card: ReactElement, size: { width: number; height: number } = CARD): Promise<ImageResponse> {
  return new ImageResponse(card, { ...size, fonts: await loadFonts() });
}
