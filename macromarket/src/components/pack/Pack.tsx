import { lineWidth } from "./measure";
import { LABELS, PACK_COLORS, PackShape, type PackColorName, type PackKind } from "./shapes";

/** How large a name can be printed in its box, on one line or two. */
export function fitLabel(text: string, w: number, h: number, max: number): { lines: string[]; size: number } {
  const words = text.split(" ");
  const splits = [[text]];
  for (let i = 1; i < words.length; i++) {
    splits.push([words.slice(0, i).join(" "), words.slice(i).join(" ")]);
  }
  let best = { lines: [text], size: 0 };
  for (const lines of splits) {
    const size = Math.min(max, (w * 0.94) / Math.max(...lines.map(lineWidth)), h / (0.92 * lines.length));
    if (size > best.size + 0.5) best = { lines, size };
  }
  return best;
}

export interface PackProps {
  kind: PackKind;
  color: PackColorName;
  /** the word printed on the package */
  label: string;
  className?: string;
  /** a description for screen readers; leave out when the name stands beside the picture */
  title?: string;
  /** cuts empty space above: the height where the picture begins (PACK_TOP) */
  top?: number;
}

/** One drawn package with its name on it. */
export function Pack({ kind, color, label, className, title, top = 0 }: PackProps) {
  const box = LABELS[kind];
  const { lines, size } = fitLabel(label, box.w, box.h, box.max);
  const lineHeight = size * 0.92;
  const firstBaseline = box.y + box.h / 2 - ((lines.length - 1) * lineHeight) / 2 + size * 0.345;
  const centers = [box.x + box.w / 2];
  if (kind === "cartons") centers.push(centers[0] - 74); // two cartons, the name on both
  return (
    <svg
      viewBox={`0 ${top} 200 ${240 - top}`}
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <PackShape kind={kind} color={PACK_COLORS[color]} />
      {centers.map((x) => (
        <text
          key={x}
          textAnchor="middle"
          fill={box.ink}
          fontSize={size.toFixed(1)}
          style={{ fontFamily: "var(--font-tag)", fontWeight: 850 }}
        >
          {lines.map((line, i) => (
            <tspan key={line} x={x} y={(firstBaseline + i * lineHeight).toFixed(1)}>
              {line}
            </tspan>
          ))}
        </text>
      ))}
    </svg>
  );
}
