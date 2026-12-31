import { articlePath, ARTICLES, SUBJECTS } from "@/articles";
import { basketOf, change, summary } from "@/lib/catalog/basket";
import { bestBuys } from "@/lib/catalog/bestBuys";
import { CATEGORIES, CATEGORY } from "@/lib/catalog/categories";
import { CLUBS } from "@/lib/catalog/clubs";
import { LISTS, rankList } from "@/lib/catalog/lists";
import { perOne, type Priced } from "@/lib/catalog/prices";
import { kcalPer10 } from "@/lib/catalog/products";
import { siteQuestions } from "@/lib/catalog/questions";
import { averagesOf, weekOf, type Shop } from "@/lib/catalog/shop";
import { capital, perUnit, said, spoken } from "@/lib/catalog/words";
import { quantile } from "@/lib/catalog/yardstick";
import { dayName, monthName, unitPrice } from "@/lib/format";
import { markdownOf, markdownTable } from "@/lib/markdown";
import { absolute, SITE } from "@/lib/site";
import { DATA_SOURCES } from "@/lib/sources";

/**
 * /llms.txt and /llms-full.txt: the site in plain Markdown for AI assistants (llmstxt.org). Built
 * from the same figures as the pages, so an assistant never quotes a number the site has dropped.
 */

const to = (path: string, name: string) => `[${name}](${absolute(path)})`;
const item = (i: Priced) => to(`/food/${i.id}`, capital(i.price?.food?.said ?? spoken(i)));
const each = (items: Priced[], price: (i: Priced) => number) => items.map((i) => `${said(i)} ${unitPrice(price(i))}`).join(", ");
const more = (p: number | null) => (p == null ? "" : p === 0 ? "the same as" : `${Math.abs(p)}% ${p > 0 ? "more" : "less"} than`);

const PAGES: [path: string, name: string, about: string][] = [
  ["/this-week", "This week's supermarket ads", "what US supermarkets advertise this week, 25 foods ranked by the price of their protein, with last week's and last year's price"],
  ["/price-index", "Protein price index", "US average prices for 20 foods and a basket of ten, month by month since 2017, with files to download"],
  ["/checker", "Price checker", "type the price you see in a store and learn whether it is a good one"],
  ["/deals", "Deals", "the price at which a pack of protein on Amazon is a deal, and the sales at Costco and Sam's Club"],
  ["/products", "Products", "every food, powder, bar and shake with its protein, calories and price"],
  ["/calculator", "Protein calculator", "how much protein a day for a body weight, and what it costs from which foods"],
  ["/compare", "Side by side", "two foods against each other: price, protein and calories"],
  ["/about", "How we work out prices", "the method, the sources and how the site earns money"],
  ["/faq", "Questions and answers", "short answers with current figures"],
];

/** The figures an answer needs most often, each with its date. */
function figures(shop: Shop): string[] {
  const { bls } = shop.market;
  const usual = averagesOf(shop);
  const { running, lines } = weekOf(shop);
  const { now, yearAgo, start } = summary(basketOf(bls));
  const until = lines.map((l) => l.item.ad!.date).sort().at(-1);
  return [
    `- Cheapest protein at US average prices (${monthName(bls.latest)}), for 10 grams: ${each(usual.slice(0, 6), (i) => i.price!.per10)}.`,
    ...(until
      ? [`- ${running ? "This week's" : "The last"} supermarket ads (until ${dayName(until)}), for 10 grams: ${each(lines.slice(0, 6).map((l) => l.item), (i) => i.ad!.per10)}.`]
      : []),
    `- The cheapest protein of each kind on this list that Amazon sells, at the maker's price for 10 grams: ${bestBuys(shop)
      .map(({ item: i, cheaper }) => `${said(i)} ${unitPrice(i.price!.per10)}, ${cheaper}% cheaper than a typical ${CATEGORY[i.category].typical}`)
      .join("; ")}.`,
    `- A basket of ten ordinary foods: ${unitPrice(now.cents!)} for 10 grams in ${monthName(now.month)}, ${more(change(now.cents, yearAgo.cents))} a year before and ${more(change(now.cents, start.cents))} in ${monthName(start.month)}.`,
    ...CATEGORIES.flatMap((c) => {
      const y = shop.yardsticks[c.slug];
      if (!y) return [];
      return [
        `- ${c.name}: ${unitPrice(quantile(y.prices, 0.5))} for 10 grams at the middle of ${y.prices.length} makers' list prices. ${unitPrice(y.good)} or less is a good price${
          y.club ? `, ${unitPrice(y.great)} or less a deal (what Costco or Sam's Club ask on an ordinary day)` : ""
        }.`,
      ];
    }),
  ];
}

const start = (shop: Shop) => {
  const checked = Object.values(shop.market.lists.prices).map((p) => p.checked).sort().at(-1)!;
  const until = weekOf(shop).lines.map((l) => l.item.ad!.date).sort().at(-1);
  return [
    `# ${SITE.name}`,
    `> ${SITE.description}`,
    "The figure on every page is the price of 10 grams of protein: the price of a pack, divided by the grams of protein in it, times ten. Bone and shell are taken off first. It makes a pound of chicken, a carton of eggs, a tub of powder and a box of bars comparable. Every ranking follows from the prices; nobody can pay for a place.",
    "Each price says what it is and how old it is:",
    [
      `- Groceries: the average price in US stores, published every month by the Bureau of Labor Statistics. Newest month: ${monthName(shop.market.bls.latest)}.`,
      `- Groceries on sale: the average price in supermarket ads, published every week by the USDA.${until ? ` Newest ads: until ${dayName(until)}.` : ""}`,
      `- Powders, bars, shakes, jerky and other packaged products: the list price in the maker's own online shop. Last checked: ${dayName(checked)}.`,
      `- Costco and Sam's Club: noted by hand. Last checked: ${dayName(CLUBS.checked)}.`,
      "- Amazon prices are not listed, because they change all day. The site says instead which price would be a deal.",
    ].join("\n"),
    "Almost every food and product page links to Amazon, and pages about fresh food also to Whole Foods on Amazon. What of the fresh food one can order there depends on the ZIP code. These are affiliate links; they change no price and no ranking.",
  ];
};

const quoting = [
  "## Quoting",
  `The figures are free to use under CC BY 4.0: please name ${SITE.name} and link to the page they come from. Prices move, so say which month or week a price belongs to. The nutrition guides give general information, not medical advice.`,
];

export function llmsTxt(shop: Shop): string {
  return [
    ...start(shop),
    "## Current figures",
    figures(shop).join("\n"),
    "## Pages",
    PAGES.map(([path, name, about]) => `- ${to(path, name)}: ${about}`).join("\n"),
    "## Guides",
    ARTICLES.map((a) => `- ${to(articlePath(a), a.title)}: ${a.description}`).join("\n"),
    "## Rankings",
    LISTS.map((l) => `- ${to(`/best/${l.slug}`, l.title)}: ${l.rule}`).join("\n"),
    "## Products by kind",
    CATEGORIES.map((c) => `- ${to(`/category/${c.slug}`, c.name)}`).join("\n"),
    "## Data",
    [
      `- ${to("/price-index/data.csv", "Monthly prices as CSV")}: 20 foods since 2017, price as sold and price of 10 grams of protein`,
      `- ${to("/price-index/ads.csv", "The newest supermarket ads as CSV")}`,
      `- ${to("/llms-full.txt", "The full text")}: tables with all current prices, the questions and answers, and every guide in one file`,
      `- ${to("/feed.xml", "RSS feed")}: new guides, and the cheapest protein every week`,
      `- ${to("/sitemap.xml", "Sitemap")}`,
    ].join("\n"),
    ...quoting,
  ].join("\n\n") + "\n";
}

const TOP = 15;

export function llmsFullTxt(shop: Shop): string {
  const { running, lines } = weekOf(shop);
  const { prices, protein, site } = siteQuestions(shop);
  const price = (i: Priced) => (i.price!.food ? perUnit(perOne(i.price!), i.price!.food.unit) : `${unitPrice(i.price!.cents)} list price`);
  return [
    ...start(shop),
    "## Current figures",
    figures(shop).join("\n"),
    `## US average prices, ${monthName(shop.market.bls.latest)}`,
    markdownTable(["Food", "Price", "10 g of protein"], averagesOf(shop).map((i) => [item(i), price(i), unitPrice(i.price!.per10)])),
    ...(lines.length
      ? [
          `## Prices in ${running ? "this week's" : "the last"} supermarket ads`,
          markdownTable(["Food", "Price", "10 g of protein", "Ads end"], lines.map(({ item: i, food }) => [item(i), perUnit(perOne(i.ad!), food.unit), unitPrice(i.ad!.per10), dayName(i.ad!.date)])),
        ]
      : []),
    ...LISTS.flatMap((l) => [
      `## ${l.title}`,
      `${l.intro(shop)} ${l.rule}`,
      l.sort
        ? markdownTable(["Product", "Calories with 10 g of protein", "10 g of protein"], rankList(l, shop).slice(0, TOP).map((i) => [item(i), String(Math.round(kcalPer10(i)!)), i.price ? unitPrice(i.price.per10) : "no price"]))
        : markdownTable(["Product", "Price", "10 g of protein"], rankList(l, shop).slice(0, TOP).map((i) => [item(i), price(i), unitPrice(i.price!.per10)])),
    ]),
    "## Questions and answers",
    ...[...prices, ...protein, ...site].flatMap(({ q, a }) => [`### ${q}`, a]),
    ...SUBJECTS.flatMap((s) => s.articles).flatMap((a) => [
      `## Guide: ${a.title}`,
      `${to(articlePath(a), "This guide on the site")}. Text checked ${dayName(a.updated)}.`,
      a.lead(shop),
      markdownOf(a.Body, { shop }),
      `Sources: ${a.sources.map((s) => `[${s.name}](${s.url})`).join("; ")}.`,
    ]),
    "## Where the prices come from",
    Object.values(DATA_SOURCES).map((s) => `- [${s.name}](${s.url})`).join("\n"),
    ...quoting,
  ].join("\n\n").replaceAll("\u00a0", " ") + "\n";
}

/** Plain text with its language and its character set named, so nothing guesses. */
export const textFile = (text: string) =>
  new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } });
