import { notFound } from "next/navigation";
import { ARTICLES, articleBySlug, articlePath } from "@/articles";
import { AmazonNote } from "@/components/AmazonNote";
import { ArticleList } from "@/components/ArticleList";
import { JsonLd } from "@/components/JsonLd";
import { Photo } from "@/components/photo/Photo";
import { PriceBoard } from "@/components/price/Board";
import { ProductTable } from "@/components/product/ProductTable";
import { Crumbs } from "@/components/site/Crumbs";
import { Sources } from "@/components/site/Sources";
import { rowOf } from "@/lib/catalog/rows";
import { getShop } from "@/lib/catalog/shop";
import { dayName } from "@/lib/format";
import { GUIDE_PHOTO } from "@/lib/photos";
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
  const { slug, title, description, lead, published, updated, sources, more, Body, order } = article;
  const products = order?.pick(shop) ?? [];
  // the photo of the 1942 guide stands in its text, with the story that goes with it
  const photo = GUIDE_PHOTO[slug].id.startsWith("/") ? null : GUIDE_PHOTO[slug];
  return (
    <>
      <article>
        <header className="wrap">
          <Crumbs trail={[{ name: "Guides", path: "/blog" }, { name: title, path: articlePath(article) }]} />
          <div className="mt-2 grid grid-cols-[minmax(0,1fr)] items-start gap-x-14 gap-y-7 lg:grid-cols-[minmax(0,1fr)_26rem]">
            <div>
              <h1 className="text-title">{title}</h1>
              <p className="prose-width mt-4 text-[1.15rem]">{lead(shop)}</p>
              <p className="mt-4 text-[0.95rem] text-ink-soft">Checked {dayName(updated)}. The prices in the text update by themselves.</p>
            </div>
            {photo && <Photo photo={photo} sizes="(min-width: 64rem) 26rem, 92vw" first />}
          </div>
        </header>
        <div className="wrap mt-12 grid grid-cols-[minmax(0,1fr)] items-start gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="article">
            <Body shop={shop} />
          </div>
          <PriceBoard shop={shop} className="lg:sticky lg:top-22" />
        </div>
        {order && products.length > 2 && (
          <section className="wrap mt-16" aria-labelledby="order">
            <h2 id="order" className="text-head">
              {order.title}
            </h2>
            <p className="prose-width mt-3">{order.rule}</p>
            <AmazonNote className="prose-width mt-2" />
            <ProductTable rows={products.map((i) => rowOf(i, shop))} caption={order.title} source="guide" className="mt-5" />
          </section>
        )}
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
