import { notFound } from "next/navigation";
import { ARTICLES, articleBySlug, articlePath } from "@/articles";
import { ArticleList } from "@/components/ArticleList";
import { JsonLd } from "@/components/JsonLd";
import { Pack } from "@/components/pack/Pack";
import { PriceBoard } from "@/components/price/Board";
import { Crumbs } from "@/components/site/Crumbs";
import { Sources } from "@/components/site/Sources";
import { getShop } from "@/lib/catalog/shop";
import { dayName } from "@/lib/format";
import { articleJsonLd, cardUrl, pageMeta } from "@/lib/seo";

export const revalidate = 3600;
export const dynamicParams = false;

export const generateStaticParams = () => ARTICLES.map(({ slug }) => ({ slug }));

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props) {
  const article = articleBySlug((await params).slug);
  if (!article) return {};
  const { title, description, published, updated, slug } = article;
  return pageMeta({ title, description, path: articlePath(article), card: `guide/${slug}`, type: "article", published, updated });
}

export default async function GuidePage({ params }: Props) {
  const article = articleBySlug((await params).slug);
  if (!article) notFound();
  const shop = await getShop();
  const { slug, title, description, lead, published, updated, packs, sources, more, Body } = article;
  return (
    <>
      <article>
        <header>
          <div className="wrap">
            <Crumbs trail={[{ name: "Guides", path: "/blog" }, { name: title, path: articlePath(article) }]} />
            <div className="mt-2 grid grid-cols-[minmax(0,1fr)] items-end gap-x-12 lg:grid-cols-[minmax(0,1fr)_auto]">
              <div className="pb-9">
                <h1 className="max-w-4xl text-title">{title}</h1>
                <p className="prose-width mt-5 text-[1.2rem] leading-[1.45]">{lead(shop)}</p>
                <p className="mt-4 text-[0.95rem] text-ink-soft">Checked {dayName(updated)}. The prices in the text update by themselves.</p>
              </div>
              <div className="flex items-end justify-center gap-3 sm:gap-5" aria-hidden="true">
                {packs.map((p) => (
                  <Pack key={p.label} {...p} className="w-24 min-w-0 sm:w-32 lg:w-36" />
                ))}
              </div>
            </div>
          </div>
          <div className="h-4 bg-black" />
        </header>
        <div className="wrap mt-10 grid grid-cols-[minmax(0,1fr)] items-start gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="article">
            <Body shop={shop} />
          </div>
          <PriceBoard shop={shop} className="lg:sticky lg:top-22" />
        </div>
        <div className="wrap mt-16">
          <Sources items={sources} title="Sources" />
        </div>
      </article>
      <section className="wrap mt-16" aria-labelledby="more">
        <h2 id="more" className="text-head">
          Read next
        </h2>
        <ArticleList articles={more.flatMap((s) => articleBySlug(s) ?? [])} className="mt-4" />
      </section>
      <JsonLd data={articleJsonLd({ title, description, path: articlePath(article), image: cardUrl(`guide/${slug}`), published, updated, sources })} />
    </>
  );
}
