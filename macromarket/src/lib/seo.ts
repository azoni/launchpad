import type { Metadata } from "next";
import { shopUrl } from "@/lib/market/lists";
import type { Priced } from "@/lib/catalog/prices";
import { fullName } from "@/lib/catalog/products";
import { absolute, SITE, SOCIALS } from "@/lib/site";

/** The drawn picture of a page, 1200 × 630 (src/app/card). */
export const cardUrl = (card: string) => `/card/${card}.png`;

/** What a search result shows of a title. */
const TITLE = 62;

/** The first wording that fits into a search result; the shortest when none does. */
export const titleThatFits = (...wordings: string[]) => wordings.find((w) => w.length <= TITLE) ?? wordings.reduce((a, b) => (b.length < a.length ? b : a));

/** Title, description, canonical address and the preview card of one page. */
export function pageMeta({
  title,
  description,
  path,
  card = "page/home",
  type = "website",
  index = true,
  published,
  updated,
}: {
  title: string;
  description: string;
  path: string;
  /** which picture stands beside a shared link: "food/large-eggs-dozen"; the site's own when left out */
  card?: string;
  type?: "website" | "article";
  index?: boolean;
  published?: string;
  updated?: string;
}): Metadata {
  const image = { url: cardUrl(card), width: 1200, height: 630, alt: title };
  return {
    // Search engines print the site's name above the title anyway, so a long title goes without it.
    title: `${title} | ${SITE.name}`.length > TITLE ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    ...(index ? {} : { robots: { index: false, follow: true } }),
    openGraph: {
      type,
      siteName: SITE.name,
      title,
      description,
      url: path,
      images: [image],
      ...(type === "article" ? { publishedTime: published, modifiedTime: updated ?? published } : {}),
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

type Schema = Record<string, unknown>;

const PUBLISHER_ID = `${SITE.url}/#publisher`;

export const publisher: Schema = {
  "@type": "Organization",
  "@id": PUBLISHER_ID,
  name: SITE.name,
  url: SITE.url,
  logo: { "@type": "ImageObject", url: `${SITE.url}/icon-512.png`, width: 512, height: 512 },
  ...(SOCIALS.length ? { sameAs: SOCIALS.map((s) => s.url) } : {}),
};

export const siteJsonLd: Schema = {
  "@context": "https://schema.org",
  "@graph": [
    publisher,
    {
      "@type": "WebSite",
      "@id": `${SITE.url}/#site`,
      name: SITE.name,
      url: SITE.url,
      description: SITE.description,
      inLanguage: "en-US",
      publisher: { "@id": PUBLISHER_ID },
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${SITE.url}/products?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

export interface Crumb {
  name: string;
  path: string;
}

export const crumbsJsonLd = (trail: Crumb[]): Schema => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [{ name: "Home", path: "/" }, ...trail].map((c, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: c.name,
    item: absolute(c.path),
  })),
});

export const listJsonLd = (name: string, items: { name: string; path: string }[]): Schema => ({
  "@context": "https://schema.org",
  "@type": "ItemList",
  name,
  numberOfItems: items.length,
  itemListOrder: "https://schema.org/ItemListOrderAscending",
  itemListElement: items.slice(0, 50).map((item, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: item.name,
    url: absolute(item.path),
  })),
});

export interface Question {
  q: string;
  a: string;
}

export const faqJsonLd = (questions: Question[]): Schema => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: questions.map(({ q, a }) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a },
  })),
});

/**
 * A packaged product. An offer is only stated when the page shows that very price: the maker's own
 * shop, with the maker as the seller. We never state a price for Amazon.
 */
export function productJsonLd(item: Priced, description: string): Schema {
  const maker = item.price?.kind === "maker" ? item.price.maker : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: fullName(item),
    description,
    url: absolute(`/food/${item.id}`),
    image: absolute(cardUrl(`food/${item.id}`)),
    ...(item.brand ? { brand: { "@type": "Brand", name: item.brand } } : {}),
    ...(maker
      ? {
          offers: {
            "@type": "Offer",
            url: shopUrl(maker),
            priceCurrency: "USD",
            price: (maker.cents / 100).toFixed(2),
            availability: maker.soldOut ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
            itemCondition: "https://schema.org/NewCondition",
            seller: { "@type": "Organization", name: item.brand ?? new URL(shopUrl(maker)).hostname },
          },
        }
      : {}),
    additionalProperty: [
      { "@type": "PropertyValue", name: "Protein in the package", value: Math.round(item.total), unitCode: "GRM" },
      { "@type": "PropertyValue", name: "Protein per serving", value: item.protein, unitCode: "GRM" },
      ...(item.price
        ? [
            {
              "@type": "PropertyValue",
              name: "Price per 10 g of protein",
              value: (item.price.per10 / 100).toFixed(2),
              unitText: "USD",
            },
          ]
        : []),
    ],
  };
}

export const articleJsonLd = (a: {
  title: string;
  description: string;
  path: string;
  image: string;
  published: string;
  updated: string;
  sources: { name: string; url: string }[];
}): Schema => ({
  "@context": "https://schema.org",
  "@type": "Article",
  headline: a.title,
  description: a.description,
  mainEntityOfPage: absolute(a.path),
  url: absolute(a.path),
  image: absolute(a.image),
  datePublished: a.published,
  dateModified: a.updated,
  inLanguage: "en-US",
  author: { "@id": PUBLISHER_ID },
  publisher,
  ...(a.sources.length
    ? { citation: a.sources.map((s) => ({ "@type": "CreativeWork", name: s.name, url: s.url })) }
    : {}),
});
