import { JsonLd } from "@/components/JsonLd";
import { faqJsonLd, type Question } from "@/lib/seo";

/**
 * Questions with their answers in the open: readable without a click, by people and machines.
 * A page with several blocks gives each an id and states the structured data once for all.
 */
export function Questions({ items, title = "Questions people ask", id = "questions", jsonLd = true }: { items: Question[]; title?: string; id?: string; jsonLd?: boolean }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="text-head">
        {title}
      </h2>
      <dl className="mt-5 grid gap-x-14 gap-y-7 lg:grid-cols-2">
        {items.map(({ q, a }) => (
          <div key={q} className="border-t border-line pt-3">
            <dt className="text-[1.15rem] leading-snug font-semibold">{q}</dt>
            <dd className="mt-1.5 text-ink-soft">{a}</dd>
          </div>
        ))}
      </dl>
      {jsonLd && <JsonLd data={faqJsonLd(items)} />}
    </section>
  );
}
