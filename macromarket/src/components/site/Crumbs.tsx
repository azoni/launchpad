import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { crumbsJsonLd, type Crumb } from "@/lib/seo";

/** The way back up. The last step is the page itself: named for search engines, not repeated on screen. */
export function Crumbs({ trail }: { trail: Crumb[] }) {
  const steps = [{ name: "Home", path: "/" }, ...trail.slice(0, -1)];
  return (
    <>
      <nav aria-label="Breadcrumb" className="no-print pt-5">
        <ol className="flex flex-wrap items-center text-[0.95rem] text-ink-soft">
          {steps.map((c, i) => (
            <li key={c.path} className="flex items-center">
              {i > 0 && (
                <span aria-hidden="true" className="px-2">
                  /
                </span>
              )}
              <Link href={c.path} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
                {c.name}
              </Link>
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd data={crumbsJsonLd(trail)} />
    </>
  );
}
