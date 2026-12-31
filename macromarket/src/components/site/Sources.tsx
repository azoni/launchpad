import type { Source } from "@/lib/nutrition";

/** Where the numbers on a page come from: named, dated and linked. */
export function Sources({ items, title = "Where the numbers come from", id = "sources" }: { items: Source[]; title?: string; id?: string }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="text-head">
        {title}
      </h2>
      <ul className="mt-5 grid max-w-4xl gap-1">
        {items.map((s) => (
          <li key={s.url}>
            <a href={s.url} rel="noopener" className="link inline-block py-2">
              {s.name}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
