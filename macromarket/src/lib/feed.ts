import { articlePath, ARTICLES } from "@/articles";
import type { Shop } from "@/lib/catalog/shop";
import { dayName } from "@/lib/format";
import { cardUrl } from "@/lib/seo";
import { absolute } from "@/lib/site";
import { weekPost } from "@/lib/social";

/** The feeds of the site: /feed.xml for feed readers, and one for each board on Pinterest (/pins/<board>.xml). */

export interface FeedEntry {
  /** stays the same forever: readers and Pinterest know by it what they already have */
  guid: string;
  title: string;
  link: string;
  description: string;
  date: Date;
  picture: { url: string; width: number; height: number };
}

const CARD = { width: 1200, height: 630 };

/** For readers: the guides, and every week the cheapest protein in the new supermarket ads. */
export function feedEntries(shop: Shop): FeedEntry[] {
  const { ads } = shop.market;
  const week = weekPost(shop);
  const entries: FeedEntry[] = ARTICLES.map((a) => ({
    guid: `macromarket-guide-${a.slug}`,
    title: a.title,
    link: articlePath(a),
    description: `${a.description} ${a.lead(shop)}`,
    date: new Date(`${a.published}T13:00:00Z`),
    picture: { url: cardUrl(`guide/${a.slug}`), ...CARD },
  }));
  if (week) {
    entries.push({
      guid: `macromarket-week-${ads.to}`,
      title: `The cheapest protein in this week's supermarket ads, until ${dayName(week.until)}`,
      link: "/this-week",
      description: week.opening,
      date: new Date(ads.fetchedAt),
      picture: { url: cardUrl("page/this-week"), ...CARD },
    });
  }
  return entries.sort((a, b) => b.date.getTime() - a.date.getTime());
}

const xml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;").replace(/\u00a0/g, " ");

export function rss({ path, title, description, home, entries }: { path: string; title: string; description: string; home: string; entries: FeedEntry[] }): Response {
  const newest = entries.reduce((a, e) => Math.max(a, e.date.getTime()), 0);
  const items = entries
    .map(
      (e) => `
    <item>
      <title>${xml(e.title)}</title>
      <link>${xml(absolute(e.link))}</link>
      <description>${xml(e.description)}</description>
      <pubDate>${e.date.toUTCString()}</pubDate>
      <guid isPermaLink="false">${xml(e.guid)}</guid>
      <media:content url="${xml(absolute(e.picture.url))}" medium="image" type="image/${e.picture.url.endsWith(".jpg") ? "jpeg" : "png"}" width="${e.picture.width}" height="${e.picture.height}"/>
    </item>`,
    )
    .join("");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${xml(title)}</title>
    <link>${xml(absolute(home))}</link>
    <description>${xml(description)}</description>
    <language>en-us</language>${newest ? `\n    <lastBuildDate>${new Date(newest).toUTCString()}</lastBuildDate>` : ""}
    <atom:link href="${xml(absolute(path))}" rel="self" type="application/rss+xml"/>${items}
  </channel>
</rss>
`,
    { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } },
  );
}
