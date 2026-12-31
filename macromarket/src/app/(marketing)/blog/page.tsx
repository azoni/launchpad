import { ARTICLES, articlePath, SUBJECTS } from "@/articles";
import { ArticleList } from "@/components/ArticleList";
import { JsonLd } from "@/components/JsonLd";
import { Crumbs } from "@/components/site/Crumbs";
import { listJsonLd, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Guides to buying protein",
  description: `${ARTICLES.length} short guides to protein: what it costs, which powder, bar or food is worth the money, how to read a label, and how much you need a day.`,
  path: "/blog",
  card: "page/guides",
});

export default function GuidesPage() {
  return (
    <div className="wrap">
      <Crumbs trail={[{ name: "Guides", path: "/blog" }]} />
      <h1 className="mt-2 text-title">Protein, explained with real prices</h1>
      <p className="prose-width mt-4 text-[1.15rem]">
        Each guide answers one question, and the answer stands at the top. The prices in the text come from the same data as the rest of the site, so they are current, not from the day a guide was
        written.
      </p>
      {SUBJECTS.map((s) => (
        <section key={s.id} aria-labelledby={s.id} className="mt-14">
          <h2 id={s.id} className="text-head">
            {s.title}
          </h2>
          <ArticleList articles={s.articles} className="mt-4" />
        </section>
      ))}
      <JsonLd data={listJsonLd("Guides to buying protein", ARTICLES.map((a) => ({ name: a.title, path: articlePath(a) })))} />
    </div>
  );
}
