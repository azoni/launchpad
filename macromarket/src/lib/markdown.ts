import Link from "next/link";
import { Fragment, isValidElement, type ComponentType, type ReactNode } from "react";
import { Photo } from "@/articles/parts";
import { Checker } from "@/components/price/Checker";
import { LineChart } from "@/components/price/LineChart";
import { absolute } from "@/lib/site";

/**
 * Our guides as Markdown. They are written as React, so that figures and links stay checked; an
 * assistant that reads the site gets the same words without the layout. Parts that only work in a
 * browser (the price field) have nothing to say here and are left out; a chart says its label, a
 * photo what it shows.
 */

type Props = { children?: ReactNode; href?: string; label?: string; className?: string } & Record<string, unknown>;

const CLIENT = Symbol.for("react.client.reference");

/** one line of words */
const line = (text: string) => text.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
const block = (text: string) => (text.trim() ? `\n\n${text.trim()}\n\n` : "");
const link = (href: string, text: string) => (line(text) ? `[${line(text)}](${absolute(href)})` : "");

function walk(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(walk).join("");
  if (!isValidElement<Props>(node)) return "";
  const { type, props } = node;
  const inside = () => walk(props.children);

  if (type === Fragment) return inside();
  if (type === Link) return link(props.href!, inside());
  if (type === LineChart) return block(`(Chart: ${props.label})`);
  if (type === Photo) return block(`(Photo: ${props.alt}) ${inside()}`);
  if (typeof type !== "string") {
    if (type === Checker || (type as unknown as { $$typeof?: symbol }).$$typeof === CLIENT) return "";
    return walk((type as (props: Props) => ReactNode)(props));
  }

  switch (type) {
    case "h2":
      return block(`### ${line(inside())}`);
    case "h3":
      return block(`#### ${line(inside())}`);
    case "p":
    case "figcaption":
    case "ul":
    case "ol":
      return block(inside());
    case "li":
      return `\n- ${line(inside())}`;
    case "b":
    case "strong":
      return `**${inside()}**`;
    case "a":
      return link(props.href!, inside());
    case "br":
      return " ";
    case "table":
      return block(table(props.children));
    case "svg":
    case "script":
      return "";
    case "span":
      // a second line in a cell or a sentence
      return /(^| )block( |$)/.test(props.className ?? "") ? `, ${inside()}` : inside();
    default:
      return inside();
  }
}

/** Every row below a node, as the texts of its cells. */
function rows(node: ReactNode): string[][] {
  if (Array.isArray(node)) return node.flatMap(rows);
  if (!isValidElement<Props>(node)) return [];
  const { type, props } = node;
  if (type === "caption") return [];
  if (type === "tr") return [cells(props.children)];
  if (typeof type === "function") return rows((type as (props: Props) => ReactNode)(props));
  return rows(props.children);
}

function cells(node: ReactNode): string[] {
  if (Array.isArray(node)) return node.flatMap(cells);
  if (!isValidElement<Props>(node)) return [];
  if (node.type === "td" || node.type === "th") return [line(walk(node.props.children)).replaceAll("|", "\\|").replaceAll("**", "")];
  return cells(node.props.children);
}

function table(node: ReactNode): string {
  const [head, ...body] = rows(node);
  return head ? markdownTable(head, body) : "";
}

export const markdownTable = (head: string[], body: string[][]) => [head, head.map(() => "---"), ...body].map((r) => `| ${r.join(" | ")} |`).join("\n");

export function markdownOf<P extends object>(Component: ComponentType<P>, props: P): string {
  return walk((Component as (props: P) => ReactNode)(props))
    .split(/\n{2,}/)
    .map((part) => (/^[|-]/.test(part.trim()) ? part.trim() : line(part)))
    .filter(Boolean)
    .join("\n\n");
}
