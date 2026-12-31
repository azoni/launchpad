import type { ReactNode } from "react";

/**
 * The store's own packages, drawn as one set. Every package stands on the bottom edge of a
 * 200 x 240 box, so things keep their relative size when they share a shelf: a gallon of milk is
 * tall, a tin of tuna is low.
 *
 * One rule for colour: orange belongs to the price tags, so no package uses it.
 */

export type PackKind =
  | "tub"
  | "pouch"
  | "barbox"
  | "cartons"
  | "cans"
  | "jar"
  | "cup"
  | "cottage"
  | "box"
  | "pasta"
  | "jug"
  | "eggs"
  | "breast"
  | "drumsticks"
  | "wholebird"
  | "mince"
  | "steak"
  | "chop"
  | "ham"
  | "fish"
  | "frozen"
  | "beans"
  | "rice"
  | "cheese"
  | "tofu"
  | "loaf"
  | "jerky"
  | "chips";

export interface PackColor {
  main: string;
  dark: string;
}

export const PACK_COLORS = {
  red: { main: "#dd3a2f", dark: "#a92119" },
  blue: { main: "#2467d8", dark: "#154498" },
  green: { main: "#2f9a45", dark: "#1c6b2d" },
  yellow: { main: "#ffd43b", dark: "#dba800" },
  teal: { main: "#0f9b9b", dark: "#0a6b6c" },
  purple: { main: "#6d4bd6", dark: "#4a2ea3" },
  pink: { main: "#ee6aa7", dark: "#bf3d7b" },
  navy: { main: "#22355f", dark: "#131f3c" },
  sky: { main: "#6cb9ee", dark: "#3787c2" },
  brown: { main: "#8b5a36", dark: "#613b20" },
} satisfies Record<string, PackColor>;
export type PackColorName = keyof typeof PACK_COLORS;

/** Where the name goes on each package, and in which ink. */
export interface LabelBox {
  x: number;
  y: number;
  w: number;
  h: number;
  ink: "#000" | "#fff";
  /** the largest letters that still look printed on the package */
  max: number;
}

const STEEL = "#cdd4da";

/** Small repeatable scatter for beans and rice: same picture on every render. */
function scatter(count: number, seed: number) {
  let s = seed;
  const next = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, () => ({ x: next(), y: next(), turn: next() * 180, tone: next() }));
}

function Bag({ grains, tones, size, color }: { grains: number; tones: string[]; size: [number, number]; color: PackColor }) {
  const id = `bag-${tones[0].slice(1)}`;
  return (
    <>
      <clipPath id={id}>
        <path d="M44 84H156L168 222Q170 240 152 240H48Q30 240 32 222Z" />
      </clipPath>
      <path d="M44 84H156L168 222Q170 240 152 240H48Q30 240 32 222Z" fill={tones[0]} />
      <g clipPath={`url(#${id})`}>
        {scatter(grains, 97).map((g, i) => (
          <ellipse
            key={i}
            cx={(28 + g.x * 144).toFixed(1)}
            cy={(100 + g.y * 142).toFixed(1)}
            rx={size[0]}
            ry={size[1]}
            transform={`rotate(${g.turn.toFixed(0)} ${(28 + g.x * 144).toFixed(1)} ${(100 + g.y * 142).toFixed(1)})`}
            fill={tones[1 + Math.floor(g.tone * (tones.length - 1))]}
          />
        ))}
        <path d="M128 100L172 100V240H140Z" fill="#000" opacity=".08" />
        <path d="M46 96L58 96L52 236L40 236Z" fill="#fff" opacity=".35" />
      </g>
      <path d="M38 46Q38 40 44 40H156Q162 40 162 46V96H38Z" fill={color.main} />
      <path d="M38 96H162V102H38Z" fill={color.dark} />
      <circle cx="100" cy="50" r="4.5" fill="#fff" />
    </>
  );
}

function Tray({ children, foam = "#eef1f4" }: { children: ReactNode; foam?: string }) {
  return (
    <>
      <rect x="10" y="104" width="180" height="136" rx="18" fill={STEEL} />
      <rect x="12" y="106" width="176" height="132" rx="16" fill={foam} />
      <rect x="24" y="118" width="152" height="108" rx="12" fill="#dbe1e6" />
      {children}
      <path d="M34 226L96 118H122L60 226Z" fill="#fff" opacity=".28" />
      <rect x="86" y="190" width="94" height="40" rx="3" fill="#fff" />
      <rect x="86" y="190" width="94" height="40" rx="3" fill="none" stroke="#000" strokeWidth="1.5" />
    </>
  );
}

const STICKER: LabelBox = { x: 90, y: 192, w: 86, h: 36, ink: "#000", max: 24 };

export const LABELS: Record<PackKind, LabelBox> = {
  tub: { x: 34, y: 112, w: 132, h: 80, ink: "#000", max: 46 },
  pouch: { x: 50, y: 100, w: 100, h: 82, ink: "#000", max: 38 },
  barbox: { x: 34, y: 186, w: 132, h: 40, ink: "#000", max: 34 },
  cartons: { x: 102, y: 112, w: 60, h: 84, ink: "#000", max: 30 },
  cans: { x: 42, y: 194, w: 116, h: 34, ink: "#fff", max: 30 },
  jar: { x: 50, y: 132, w: 100, h: 66, ink: "#000", max: 36 },
  cup: { x: 52, y: 128, w: 96, h: 66, ink: "#fff", max: 38 },
  cottage: { x: 46, y: 166, w: 108, h: 52, ink: "#fff", max: 32 },
  box: { x: 38, y: 74, w: 106, h: 74, ink: "#000", max: 40 },
  pasta: { x: 56, y: 72, w: 88, h: 48, ink: "#fff", max: 32 },
  jug: { x: 42, y: 160, w: 116, h: 44, ink: "#fff", max: 40 },
  eggs: { x: 36, y: 200, w: 128, h: 32, ink: "#000", max: 32 },
  breast: STICKER,
  drumsticks: STICKER,
  wholebird: STICKER,
  mince: STICKER,
  steak: STICKER,
  chop: STICKER,
  ham: STICKER,
  fish: STICKER,
  frozen: { x: 44, y: 74, w: 112, h: 56, ink: "#fff", max: 40 },
  beans: { x: 44, y: 58, w: 112, h: 34, ink: "#fff", max: 32 },
  rice: { x: 44, y: 58, w: 112, h: 34, ink: "#fff", max: 32 },
  cheese: { x: 44, y: 180, w: 112, h: 40, ink: "#fff", max: 32 },
  tofu: { x: 46, y: 184, w: 108, h: 42, ink: "#fff", max: 36 },
  loaf: { x: 52, y: 184, w: 100, h: 36, ink: "#fff", max: 32 },
  jerky: { x: 48, y: 92, w: 104, h: 48, ink: "#000", max: 34 },
  chips: { x: 50, y: 104, w: 100, h: 70, ink: "#000", max: 34 },
};

/** How far from the top edge of the 240 high box each package begins. */
export const PACK_TOP: Record<PackKind, number> = {
  tub: 28, pouch: 34, barbox: 118, cartons: 34, cans: 126, jar: 68, cup: 92, cottage: 140, box: 30, pasta: 48,
  jug: 24, eggs: 139, breast: 104, drumsticks: 104, wholebird: 104, mince: 104, steak: 104, chop: 104, ham: 104,
  fish: 104, frozen: 45, beans: 40, rice: 40, cheese: 146, tofu: 150, loaf: 131, jerky: 34, chips: 40,
};

/** The picture of one package, without its name. */
export function PackShape({ kind, color }: { kind: PackKind; color: PackColor }) {
  const c = color.main;
  const d = color.dark;
  switch (kind) {
    case "tub":
      return (
        <>
          <rect x="34" y="28" width="132" height="38" rx="7" fill={d} />
          <path d="M44 34V60M56 34V60M68 34V60M80 34V60M92 34V60M104 34V60M116 34V60M128 34V60M140 34V60M152 34V60" stroke="#fff" strokeWidth="2" opacity=".22" />
          <path d="M26 82Q26 68 40 68H160Q174 68 174 82V226Q174 240 160 240H40Q26 240 26 226Z" fill={c} />
          <rect x="26" y="104" width="148" height="96" fill="#fff" />
          <rect x="26" y="200" width="148" height="9" fill={d} />
          <path d="M150 68H160Q174 68 174 82V226Q174 240 160 240H150Z" fill="#000" opacity=".13" />
          <rect x="36" y="76" width="6" height="156" rx="3" fill="#fff" opacity=".45" />
        </>
      );
    case "pouch":
      return (
        <>
          <path d="M40 34H160L170 212Q172 240 150 240H50Q28 240 30 212Z" fill={c} />
          <rect x="40" y="34" width="120" height="17" fill={d} />
          <path d="M41 60H159" stroke={d} strokeWidth="3" />
          <rect x="44" y="92" width="112" height="98" rx="4" fill="#fff" />
          <path d="M31 208Q100 186 169 208L170 212Q172 240 150 240H50Q28 240 30 212Z" fill={d} opacity=".75" />
          <path d="M146 34H160L170 212Q172 240 150 240H142Z" fill="#000" opacity=".12" />
        </>
      );
    case "barbox":
      return (
        <>
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <path d={`M${31 + i * 28} ${118 + (i % 2) * 5}H${57 + i * 28}V190H${31 + i * 28}Z`} fill={i % 2 ? d : c} />
              <path d={`M${31 + i * 28} ${126 + (i % 2) * 5}H${57 + i * 28}`} stroke="#fff" strokeWidth="2" opacity=".55" />
              <rect x={37 + i * 28} y={136 + (i % 2) * 5} width="14" height="42" rx="2" fill="#fff" opacity=".85" />
            </g>
          ))}
          <path d="M16 148L38 172H162L184 148V240H16Z" fill={c} />
          <path d="M162 172L184 148V240H162Z" fill="#000" opacity=".14" />
          <rect x="28" y="182" width="144" height="48" rx="3" fill="#fff" />
        </>
      );
    case "cartons":
      return (
        <>
          {[26, 100].map((x, i) => (
            <g key={x}>
              <rect x={x + 24} y={i ? 34 : 34} width="28" height="16" rx="3" fill={d} />
              <path d={`M${x} 68L${x + 12} 48H${x + 64}L${x + 76} 68Z`} fill={d} opacity=".85" />
              <rect x={x} y="68" width="76" height="172" fill={c} />
              <rect x={x} y="108" width="76" height="92" fill="#fff" />
              <rect x={x + 62} y="68" width="14" height="172" fill="#000" opacity=".14" />
            </g>
          ))}
          <path d="M100 68V240" stroke="#000" strokeWidth="1.5" opacity=".25" />
        </>
      );
    case "cans":
      return (
        <>
          {[134, 187].map((y, i) => (
            <g key={y}>
              <rect x="30" y={y} width="140" height="53" rx="5" fill={STEEL} />
              <rect x="33" y={y + 7} width="134" height="39" fill={i ? c : d} />
              <rect x="146" y={y + 2} width="22" height="49" fill="#000" opacity=".14" />
              <rect x="42" y={y + 5} width="6" height="43" fill="#fff" opacity=".4" />
              <path d={`M32 ${y + 4}H168M32 ${y + 49}H168`} stroke="#eef1f3" strokeWidth="2.5" />
            </g>
          ))}
          <ellipse cx="100" cy="135" rx="69" ry="9" fill="#e4e8eb" />
          <ellipse cx="100" cy="135" rx="57" ry="6.2" fill="none" stroke="#aab3ba" strokeWidth="1.8" />
        </>
      );
    case "jar":
      return (
        <>
          <rect x="48" y="68" width="104" height="30" rx="6" fill={d} />
          <path d="M58 73V94M70 73V94M82 73V94M94 73V94M106 73V94M118 73V94M130 73V94M142 73V94" stroke="#fff" strokeWidth="2" opacity=".25" />
          <path d="M42 116Q42 98 60 98H140Q158 98 158 116V224Q158 240 142 240H58Q42 240 42 224Z" fill="#b9793f" />
          <rect x="42" y="124" width="116" height="84" fill="#fff" />
          <rect x="42" y="208" width="116" height="8" fill={c} />
          <rect x="42" y="124" width="116" height="7" fill={c} />
          <path d="M138 98H140Q158 98 158 116V224Q158 240 142 240H138Z" fill="#000" opacity=".12" />
          <rect x="52" y="104" width="6" height="130" rx="3" fill="#fff" opacity=".5" />
        </>
      );
    case "cup":
      return (
        <>
          <rect x="34" y="92" width="132" height="17" rx="6" fill={d} />
          <path d="M42 109H158L148 228Q147 240 135 240H65Q53 240 52 228Z" fill={c} />
          <path d="M49 204Q76 190 101 204T151 204L148 228Q147 240 135 240H65Q53 240 52 228Z" fill="#fff" opacity=".3" />
          <path d="M138 109H158L148 228Q147 240 135 240H130Z" fill="#000" opacity=".12" />
          <path d="M54 114H61L68 234H62Z" fill="#fff" opacity=".4" />
        </>
      );
    case "cottage":
      return (
        <>
          <rect x="24" y="140" width="152" height="16" rx="6" fill={d} />
          <path d="M31 156H169L160 229Q159 240 148 240H52Q41 240 40 229Z" fill={c} />
          <path d="M148 156H169L160 229Q159 240 148 240H140Z" fill="#000" opacity=".13" />
          <path d="M41 160H48L55 235H49Z" fill="#fff" opacity=".4" />
          <path d="M39 222Q62 212 84 222T129 222T161 220L160 229Q159 240 148 240H52Q41 240 40 229Z" fill="#fff" opacity=".3" />
        </>
      );
    case "box":
      return (
        <>
          <path d="M150 30L174 40V232L150 240Z" fill={d} />
          <rect x="30" y="30" width="122" height="210" fill={c} />
          <rect x="30" y="30" width="122" height="10" fill={d} />
          <rect x="30" y="66" width="122" height="88" fill="#fff" />
          <circle cx="91" cy="196" r="30" fill="#fff" opacity=".92" />
          {[[78, 190], [92, 182], [105, 191], [84, 204], [99, 205], [91, 194]].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="7" fill="none" stroke="#c98b3f" strokeWidth="5" />
          ))}
        </>
      );
    case "pasta":
      return (
        <>
          <path d="M148 48L162 55V234L148 240Z" fill={d} />
          <rect x="50" y="48" width="100" height="192" fill={c} />
          <rect x="66" y="136" width="68" height="88" rx="34" fill="#fff6dc" />
          <clipPath id="pasta-window">
            <rect x="66" y="136" width="68" height="88" rx="34" />
          </clipPath>
          <g clipPath="url(#pasta-window)" stroke="#e3b34d" strokeWidth="4">
            <path d="M72 130V230M80 130V230M88 130V230M96 130V230M104 130V230M112 130V230M120 130V230M128 130V230" />
          </g>
        </>
      );
    case "jug":
      return (
        <>
          <path d="M68 44C68 62 32 66 32 100V226Q32 240 46 240H154Q168 240 168 226V116C168 78 118 74 104 44Z" fill="#e9f0f5" />
          <path d="M68 44C68 62 32 66 32 100V226Q32 240 46 240H154Q168 240 168 226V116C168 78 118 74 104 44Z" fill="none" stroke="#b9c6d0" strokeWidth="2" />
          <path d="M128 98Q128 90 135 90Q152 96 152 118V138Q152 147 144 147H136Q128 147 128 138Z" fill="#fff" stroke="#b9c6d0" strokeWidth="2" />
          <rect x="64" y="24" width="44" height="21" rx="4" fill={c} />
          <path d="M72 28V41M80 28V41M88 28V41M96 28V41" stroke="#fff" strokeWidth="2" opacity=".35" />
          <path d="M33 152H167V212H33Z" fill={c} />
          <path d="M33 212H167V218H33Z" fill={d} />
          <path d="M44 100Q46 82 62 74V146H44Z" fill="#fff" opacity=".8" />
          <rect x="148" y="152" width="19" height="66" fill="#000" opacity=".12" />
        </>
      );
    case "eggs":
      return (
        <>
          {[0, 1, 2, 3, 4].map((i) => (
            <ellipse key={i} cx={44 + i * 28} cy="158" rx="14" ry="19" fill="#e7c9a5" />
          ))}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i}>
              <ellipse cx={30 + i * 28} cy="172" rx="14.5" ry="20" fill={i % 3 === 1 ? "#f3dcc0" : "#f8e8d4"} />
              <ellipse cx={26 + i * 28} cy="164" rx="4" ry="6" fill="#fff" opacity=".7" />
            </g>
          ))}
          <path d="M12 178Q30 200 44 180Q58 200 72 180Q86 200 100 180Q114 200 128 180Q142 200 156 180Q170 200 188 178L180 232Q179 240 170 240H30Q21 240 20 232Z" fill={c} />
          <path d="M20 232Q21 240 30 240H170Q179 240 180 232L181 226H19Z" fill={d} />
        </>
      );
    case "breast":
      return (
        <Tray>
          <path d="M34 176C30 146 58 124 88 130C112 134 112 162 94 182C78 200 42 204 34 176Z" fill="#f4b9a6" />
          <path d="M44 172C44 152 64 138 84 142" fill="none" stroke="#fbd6c9" strokeWidth="6" strokeLinecap="round" />
          <path d="M98 152C106 128 142 122 160 138C176 154 164 184 138 186C114 190 90 178 98 152Z" fill="#efab96" />
          <path d="M110 152C116 140 134 134 148 140" fill="none" stroke="#f8cbbb" strokeWidth="6" strokeLinecap="round" />
        </Tray>
      );
    case "drumsticks":
      return (
        <Tray>
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${i * 45} ${i % 2 ? 344 : 340}) scale(1 -1)`}>
              <rect x="48" y="176" width="11" height="36" rx="5" fill="#fff4e6" />
              <circle cx="49" cy="212" r="6.5" fill="#fff4e6" />
              <circle cx="58" cy="212" r="6.5" fill="#fff4e6" />
              <path d="M53 126C76 126 78 156 66 174Q60 186 53 186Q46 186 40 174C28 156 30 126 53 126Z" fill={i % 2 ? "#eba68c" : "#f0b49b"} />
              <path d="M42 150Q42 138 52 136" fill="none" stroke="#fbd9ca" strokeWidth="5" strokeLinecap="round" />
            </g>
          ))}
        </Tray>
      );
    case "wholebird":
      return (
        <Tray>
          <path d="M38 180C30 146 62 122 100 122S170 146 162 180C156 208 132 214 100 214S44 208 38 180Z" fill="#f2bd9e" />
          <path d="M40 184C24 176 24 154 40 148C58 150 66 172 56 190Z" fill="#e8a987" />
          <path d="M160 184C176 176 176 154 160 148C142 150 134 172 144 190Z" fill="#e8a987" />
          <path d="M66 150Q84 134 108 134" fill="none" stroke="#fbdcca" strokeWidth="8" strokeLinecap="round" />
          <path d="M100 128V176" stroke="#dc9875" strokeWidth="3" strokeLinecap="round" />
        </Tray>
      );
    case "mince":
      return (
        <Tray>
          <rect x="30" y="124" width="140" height="96" rx="10" fill="#b52b24" />
          <g fill="none" stroke="#dc5547" strokeWidth="7" strokeLinecap="round">
            <path d="M40 138q10 -9 20 0t20 0t20 0t20 0t20 0t18 0" />
            <path d="M38 156q10 9 20 0t20 0t20 0t20 0t20 0t18 0" />
            <path d="M40 174q10 -9 20 0t20 0t20 0t20 0t20 0t18 0" />
            <path d="M38 192q10 9 20 0t20 0t20 0" />
            <path d="M40 209q10 -9 20 0t20 0" />
          </g>
          <g fill="none" stroke="#f0a08f" strokeWidth="3" strokeLinecap="round">
            <path d="M60 147q8 5 14 0M112 146q8 5 14 0M84 165q8 -5 14 0M136 165q8 -5 14 0M52 183q8 5 14 0" />
          </g>
        </Tray>
      );
    case "steak":
      return (
        <Tray>
          <path d="M34 178C28 148 52 126 92 126C140 124 170 138 168 162C166 188 132 190 108 200C80 214 40 212 34 178Z" fill="#f7e2d3" />
          <path d="M42 176C38 152 60 134 92 134C132 132 160 142 159 161C157 180 128 182 104 192C80 204 48 204 42 176Z" fill="#bf342d" />
          <path d="M62 172Q74 158 90 162M98 148Q112 142 124 150M78 186Q86 178 98 182M128 166Q136 158 146 162" fill="none" stroke="#f0b4a4" strokeWidth="3.5" strokeLinecap="round" />
        </Tray>
      );
    case "chop":
      return (
        <Tray>
          <path d="M36 150C38 128 70 122 100 130C122 136 132 150 152 148C168 146 174 156 168 168C158 186 126 182 108 192C82 206 44 206 36 178Z" fill="#fbe9dd" />
          <path d="M46 154C50 138 74 134 96 140C118 146 130 160 150 158C160 157 162 162 158 167C148 176 122 172 102 182C80 194 52 194 46 174Z" fill="#e98f86" />
          <path d="M62 186C70 166 66 150 56 138" fill="none" stroke="#fdf6ee" strokeWidth="8" strokeLinecap="round" />
          <path d="M84 152Q96 150 106 158" fill="none" stroke="#f6c0b8" strokeWidth="5" strokeLinecap="round" />
        </Tray>
      );
    case "ham":
      return (
        <Tray>
          <rect x="148" y="140" width="28" height="14" rx="7" fill="#fff4e6" />
          <path d="M32 176C26 142 62 120 104 124C140 128 158 138 158 152C158 182 126 214 82 214C54 214 36 200 32 176Z" fill="#d4675f" />
          <path d="M40 172C38 148 66 132 100 134" fill="none" stroke="#efa49a" strokeWidth="7" strokeLinecap="round" />
          <path d="M56 140L104 208M80 130L132 194M104 126L148 176M48 198L92 128M74 210L122 126M104 210L146 138" stroke="#fff" strokeWidth="2" opacity=".55" />
        </Tray>
      );
    case "fish":
      return (
        <Tray>
          <path d="M30 170C34 142 74 128 118 130C150 132 170 146 170 160C170 178 146 190 112 194C72 198 28 196 30 170Z" fill="#f4835f" />
          <path d="M58 140Q50 166 62 192M82 134Q74 164 86 194M106 131Q98 162 110 193M130 133Q122 160 134 189M152 141Q146 160 154 180" fill="none" stroke="#fcc3ac" strokeWidth="4" strokeLinecap="round" />
        </Tray>
      );
    case "frozen":
      return (
        <>
          <path d="M34 54Q100 44 166 54L170 232Q100 246 30 232Z" fill={c} />
          <path d="M34 54L42 48L50 53L58 47L66 52L74 46L82 51L90 45L98 50L106 45L114 50L122 46L130 51L138 47L146 52L154 48L166 54L165 64Q100 54 35 64Z" fill={d} />
          <ellipse cx="100" cy="182" rx="52" ry="38" fill="#eaf5fb" />
          <g fill="none" stroke="#f08a72" strokeWidth="11" strokeLinecap="round">
            <path d="M74 190C66 170 86 158 98 170" />
            <path d="M108 204C98 188 116 172 130 184" />
          </g>
          <path d="M148 52L166 54L170 232L150 236Z" fill="#000" opacity=".12" />
        </>
      );
    case "beans":
      return <Bag grains={190} size={[9, 5.6]} tones={["#8f3f2c", "#b0533a", "#7a3122", "#c56a4c", "#94402c"]} color={color} />;
    case "rice":
      return <Bag grains={260} size={[7, 2.6]} tones={["#e9dfc9", "#fffaf0", "#f6ecd6", "#ddd0b4", "#ffffff"]} color={color} />;
    case "cheese":
      return (
        <>
          <path d="M26 164L48 146H178V218L160 240H26Z" fill="#eab308" />
          <rect x="26" y="164" width="134" height="76" fill="#ffd95a" />
          <path d="M26 164L48 146H178L160 164Z" fill="#ffe791" />
          <rect x="26" y="176" width="134" height="48" fill={c} />
          <path d="M160 176L178 158V206L160 224Z" fill={d} />
        </>
      );
    case "tofu":
      return (
        <>
          <path d="M42 150H158L172 170H28Z" fill="#f4f7f5" />
          <path d="M56 154H144L152 166H48Z" fill="#fff" stroke="#d5ddd7" strokeWidth="1.5" />
          <rect x="24" y="168" width="152" height="12" rx="4" fill="#dfe7e1" />
          <path d="M30 180H170L162 232Q160 240 152 240H48Q40 240 38 232Z" fill={c} />
          <path d="M150 180H170L162 232Q160 240 152 240H144Z" fill="#000" opacity=".13" />
        </>
      );
    case "loaf":
      return (
        <>
          <path d="M22 178C18 146 40 138 62 142C78 128 122 128 138 142C164 136 184 148 178 178V228Q178 240 166 240H34Q22 240 22 228Z" fill="#c98645" />
          <path d="M34 176C32 156 46 150 64 154C80 142 120 142 136 154C156 150 168 158 166 178" fill="none" stroke="#e4ac6d" strokeWidth="7" strokeLinecap="round" />
          <rect x="22" y="180" width="156" height="44" fill={c} />
          <path d="M156 180H178V224H156Z" fill="#000" opacity=".14" />
        </>
      );
    case "jerky":
      return (
        <>
          <path d="M38 34H162L168 230Q168 240 158 240H42Q32 240 32 230Z" fill={c} />
          <rect x="38" y="34" width="124" height="24" fill={d} />
          <rect x="86" y="42" width="28" height="8" rx="4" fill="#fff" />
          <rect x="42" y="84" width="116" height="62" rx="4" fill="#fff" />
          <path d="M48 164H152V216Q152 224 144 224H56Q48 224 48 216Z" fill="#f4ece2" />
          <path d="M56 178Q74 168 92 178T128 178L146 172V186Q128 194 110 186T74 188L56 194Z" fill="#7c2f1f" />
          <path d="M60 204Q80 196 100 204T144 200V214Q122 220 100 214T60 216Z" fill="#94402b" />
          <path d="M146 34H162L168 230Q168 240 158 240H148Z" fill="#000" opacity=".13" />
        </>
      );
    case "chips":
      return (
        <>
          <path d="M36 50Q34 146 42 232Q100 242 158 232Q166 146 164 50Q100 60 36 50Z" fill={c} />
          <path d="M34 40L42 46L50 40L58 46L66 40L74 46L82 40L90 46L98 40L106 46L114 40L122 46L130 40L138 46L146 40L154 46L166 40L165 60Q100 68 35 60Z" fill={d} />
          <path d="M40 222Q100 232 160 222L159 240L150 235L142 240L134 235L126 240L118 235L110 240L102 235L94 240L86 235L78 240L70 235L62 240L54 235L46 240L41 236Z" fill={d} />
          <ellipse cx="100" cy="140" rx="55" ry="46" fill="#fff" />
          <path d="M148 56L164 50Q166 146 158 232L144 234Q154 146 148 56Z" fill="#000" opacity=".12" />
        </>
      );
  }
}
