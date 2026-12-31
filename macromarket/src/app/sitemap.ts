import type { MetadataRoute } from "next";
import { articlePath, ARTICLES } from "@/articles";
import { CATEGORIES } from "@/lib/catalog/categories";
import { CLUBS } from "@/lib/catalog/clubs";
import { compareSlug, pairItems, PAIRS, worthFinding } from "@/lib/catalog/compare";
import { LISTS, rankList } from "@/lib/catalog/lists";
import type { Priced } from "@/lib/catalog/prices";
import { getShop, isPlainFood } from "@/lib/catalog/shop";
import { absolute, SITE } from "@/lib/site";

export const revalidate = 3600;

/** Every page that should be found, each with the day its figures or its text last changed. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const shop = await getShop();
  const { bls, ads, lists } = shop.market;
  const day = (text: string) => text.slice(0, 10);
  const latest = (days: string[]) => days.reduce((a, b) => (b > a ? b : a), SITE.written);

  const moved = Object.values(lists.prices).flatMap((p) => p.since ?? []);
  const averages = day(bls.fetchedAt);
  const week = day(ads.fetchedAt);
  const all = latest([averages, week, ...moved]);

  const changed = (i: Priced): string =>
    latest(isPlainFood(i.id) ? [averages, ...(i.lastAd ? [week] : [])] : [lists.prices[i.id]?.since ?? SITE.written]);
  const changedIn = (items: Priced[]) => latest(items.map(changed));

  const page = (path: string, lastModified: string) => ({ url: absolute(path), lastModified });

  return [
    page("/", latest([averages, week])),
    page("/this-week", week),
    page("/price-index", averages),
    page("/deals", latest([CLUBS.checked, ...moved])),
    page("/checker", all),
    page("/calculator", averages),
    page("/products", all),
    page("/best", SITE.written),
    ...LISTS.map((l) => page(`/best/${l.slug}`, changedIn(rankList(l, shop).slice(0, 25)))),
    ...CATEGORIES.map((c) => page(`/category/${c.slug}`, changedIn(shop.items.filter((i) => i.category === c.slug)))),
    page("/blog", latest(ARTICLES.map((a) => a.updated))),
    ...ARTICLES.map((a) => page(articlePath(a), a.updated)),
    page("/compare", SITE.written),
    ...PAIRS.flatMap((pair) => {
      const both = pairItems(shop, pair);
      return both && worthFinding(pair, both, shop) ? [page(`/compare/${compareSlug(pair)}`, changedIn(both))] : [];
    }),
    ...shop.items.map((i) => page(`/food/${i.id}`, changed(i))),
    page("/coach", SITE.written),
    page("/about", SITE.written),
    page("/faq", averages),
    page("/disclosure", SITE.written),
    page("/privacy", SITE.written),
    page("/terms", SITE.written),
  ];
}
