import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

/** What the guides are built from. */

/** A link to a source, on the words it stands for. */
export const Src = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} rel="noopener" className="link">
    {children}
  </a>
);

/** A link to one of our own pages. */
export const Go = ({ href, children }: { href: string; children: ReactNode }) => (
  <Link href={href} className="link">
    {children}
  </Link>
);

interface PhotoProps {
  /** a file in public/photos */
  src: string;
  width: number;
  height: number;
  alt: string;
  /** for a photo at the top of the page */
  preload?: boolean;
  /** what it shows, and who took it */
  children: ReactNode;
}

/** A photograph with its caption. Only real ones, free to use, with the name of the photographer. */
export const Photo = ({ src, width, height, alt, preload, children }: PhotoProps) => (
  <figure className="article-wide">
    <Image src={`/photos/${src}`} width={width} height={height} alt={alt} preload={preload} sizes="(min-width: 54rem) 50rem, 100vw" className="h-auto w-full" />
    <figcaption className="mt-2.5 text-[0.95rem] text-ink-soft">{children}</figcaption>
  </figure>
);

export interface Row {
  name: ReactNode;
  href?: string;
  note?: ReactNode;
  cells?: ReactNode[];
  /** the price in the last column */
  unit?: ReactNode;
}

/** A table. With `unit` the last column is the price of the same amount of protein in every row, in green. */
export function Rows({ caption, head, rows, unit, note }: { caption: string; head: string[]; rows: Row[]; unit?: string; note?: ReactNode }) {
  return (
    <figure className="article-wide">
      <table className="ptable">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
            {unit && (
              <th scope="col" className="ptable-unit">
                {unit}
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <th scope="row">
                {r.href ? (
                  <Link href={r.href} className="link inline-block py-1 font-bold">
                    {r.name}
                  </Link>
                ) : (
                  <span className="font-bold">{r.name}</span>
                )}
                {r.note && <span className="block text-[0.9rem] text-ink-soft">{r.note}</span>}
              </th>
              {r.cells?.map((c, j) => (
                <td key={j}>{c}</td>
              ))}
              {unit && (
                <td className={r.unit ? "ptable-unit" : "ptable-unit ptable-none"}>
                  {r.unit ? <span className="figure text-[1.3rem] sm:text-[1.45rem]">{r.unit}</span> : <span className="text-[0.9rem]">none</span>}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {note && <figcaption className="mt-2.5 text-[0.95rem] text-ink-soft">{note}</figcaption>}
    </figure>
  );
}
