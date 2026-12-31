import Link from "next/link";
import { articlePath } from "@/articles";
import type { Article } from "@/articles/types";
import { Photo } from "@/components/photo/Photo";
import { GUIDE_PHOTO, type Photo as Food } from "@/lib/photos";
import { cn } from "@/lib/utils";

/** A photo with a headline and a line or two beside it. */
export function PhotoLine({ href, photo, title, text }: { href: string; photo: Food; title: string; text: string }) {
  return (
    <Link href={href} className="group grid grid-cols-[6.5rem_1fr] items-start gap-4 sm:grid-cols-[10rem_1fr] sm:gap-5">
      <Photo photo={photo} sizes="(min-width: 40rem) 10rem, 6.5rem" />
      <span>
        <span className="block text-[1.1rem] leading-snug font-semibold underline-offset-3 group-hover:underline">{title}</span>
        <span className="mt-1 block text-[0.97rem] leading-snug text-ink-soft max-sm:line-clamp-3">{text}</span>
      </span>
    </Link>
  );
}

/** Guides as a list of headlines, each with its photo. */
export function ArticleList({ articles, className }: { articles: Article[]; className?: string }) {
  return (
    <ul className={cn("grid gap-x-12 gap-y-7 lg:grid-cols-2 lg:gap-y-9", className)}>
      {articles.map((a) => (
        <li key={a.slug}>
          <PhotoLine href={articlePath(a)} photo={GUIDE_PHOTO[a.slug]} title={a.title} text={a.description} />
        </li>
      ))}
    </ul>
  );
}
