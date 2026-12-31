import Link from "next/link";
import { articlePath } from "@/articles";
import type { Article } from "@/articles/types";
import { Pack } from "@/components/pack/Pack";
import { dayName } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Guides as a list of headlines, each with the package it is about standing beside it. */
export function ArticleList({ articles, className }: { articles: Article[]; className?: string }) {
  return (
    <ul className={cn("grid gap-x-12 lg:grid-cols-2", className)}>
      {articles.map((a) => (
        <li key={a.slug} className="border-t-2 border-black">
          <Link href={articlePath(a)} className="group grid grid-cols-[5.5rem_1fr] gap-5 py-6 sm:grid-cols-[7rem_1fr]">
            <span className="self-end border-b-[10px] border-black">
              <Pack {...a.packs[0]} className="w-full" />
            </span>
            <span>
              <span className="block font-tag text-sub font-[850] underline-offset-4 group-hover:underline group-hover:decoration-price group-hover:decoration-4">
                {a.title}
              </span>
              <span className="mt-2 block text-[1rem] leading-snug">{a.description}</span>
              <span className="mt-2 block text-[0.9rem] text-ink-soft">{dayName(a.updated)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
