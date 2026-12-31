import { articleBySlug, articlePath } from "@/articles";
import { twenty } from "@/articles/are-protein-bars-and-shakes-worth-it";
import { amountText, costs, middleOf, portionsOf } from "@/articles/figures";
import { enough, month } from "@/articles/one-gram-of-protein-per-pound";
import { thenAndNow } from "@/articles/food-prices-1942-and-now";
import { amount, cents, waysOf } from "@/articles/protein-after-training";
import { COSTCO, COSTCO_GRAMS } from "@/articles/why-is-protein-powder-so-expensive";
import PLAN from "@/data/pins.json";
import { basketOf, change, per10Series, summary } from "@/lib/catalog/basket";
import { CATEGORY, categoryOf } from "@/lib/catalog/categories";
import { roundDown } from "@/lib/catalog/clubs";
import { pairAnswer, pairBySlug, pairCalories, pairItems, pairQuestion } from "@/lib/catalog/compare";
import { dayData } from "@/lib/catalog/day";
import { listBySlug, rankList } from "@/lib/catalog/lists";
import { amountOf, fillDay } from "@/lib/catalog/portions";
import { perOne, type Priced } from "@/lib/catalog/prices";
import { kcalPer10 } from "@/lib/catalog/products";
import { averagesOf, type Shop } from "@/lib/catalog/shop";
import type { CategorySlug } from "@/lib/catalog/types";
import { capital, perUnit, rowOf, said } from "@/lib/catalog/words";
import { dayName, dollars, grams, inWords, monthName, unitPrice, wholeDollars } from "@/lib/format";
import { FOOD_BY_ID } from "@/lib/market/foods";
import { GOALS, gramsFor } from "@/lib/nutrition";
import type { Row } from "@/lib/og";
import { AISLE_PHOTO, foodPhoto, GUIDE_PHOTO, LIST_PHOTO, type Photo } from "@/lib/photos";

/**
 * The Pinterest pins. Every board has its own feed, /pins/<board>.xml. Pinterest reads it and
 * posts each new entry by itself, with a photo or with the tall picture from /card/pin/<id>.png.
 *
 * src/data/pins.json is the calendar: two pins for every board on the first day, then one a day.
 * Its days are fixed on purpose: a calendar worked out on the fly would shift when a guide is
 * added, and Pinterest could post a pin twice. For the same reason a pin never changes its board.
 * New pins go to the end. A pin about the price index adds itself every month.
 */

/** Named the way people search on Pinterest: it decides by the board what a pin is about. */
export const BOARDS = {
  "cheap-high-protein-foods": {
    name: "Cheap high protein foods",
    about:
      "What the protein in ordinary groceries costs: eggs, chicken, beans, milk, yogurt, pork and more, compared by the price of 10 grams of protein. With new US average prices every month.",
  },
  "high-protein-snacks": {
    name: "High protein snacks",
    about: "Protein bars, shakes, chips, jerky and cereal side by side: how much protein is in them, what it costs, and how many calories come with it.",
  },
  "protein-powder": {
    name: "Protein powder",
    about: "Whey, casein, pea and soy protein powder: what a good price is, how to read the label, and which tub gives you the most protein for the money.",
  },
  "old-grocery-prices": {
    name: "Old grocery stores and their prices",
    about: "Real photos of store windows and price signs from 1940 to 2011, what the food would cost in today's money, and what it costs now.",
  },
} as const;

export type Board = keyof typeof BOARDS;
export const isBoard = (slug: string): slug is Board => Object.hasOwn(BOARDS, slug);
export const feedPath = (board: Board) => `/pins/${board}.xml`;

export type PinPicture =
  /** a real photo from public/photos/pins, without a word on it */
  | { form: "photo"; file: string; width: number; height: number }
  /** a photo or two, a headline and a short table, drawn at /card/pin/<id>.png */
  | (Table & { form: "table"; photos: Photo[] });

interface Table {
  title: string;
  /** what the figures at the right stand for */
  head?: string;
  rows: Row[];
  note: string;
}

export interface Pin {
  id: string;
  board: Board;
  date: Date;
  path: string;
  title: string;
  description: string;
  picture: PinPicture;
}

interface Planned {
  id: string;
  board: Board;
  kind: "guide" | "list" | "pair" | "aisle" | "photo";
  of: string;
  date: string;
}

const MAX_TITLE = 100;
const MAX_DESCRIPTION = 480;

/** nine in the morning in New York */
const dateOf = (p: Planned) => new Date(`${p.date}T14:00:00Z`);

/** Whole sentences, as many as fit. */
function fit(...texts: (string | null | false)[]): string {
  let out = "";
  for (const sentence of texts.filter(Boolean).join(" ").split(/(?<=[.!?]) (?=[A-Z0-9“])/)) {
    if (out && out.length + sentence.length + 1 > MAX_DESCRIPTION) break;
    out += (out && " ") + sentence;
  }
  return out.replaceAll("\u00a0", " ");
}

/** Where the prices on a picture come from and from which month: a pin is looked at for years. */
function dated(items: Priced[], shop: Shop): string {
  const kinds = new Set(items.map((i) => i.price?.kind));
  const ads = items.find((i) => i.price?.kind === "ads");
  const parts: [string, string][] = [];
  if (kinds.has("average")) parts.push(["US average prices", monthName(shop.market.bls.latest)]);
  if (ads) parts.push(["average prices in supermarket ads", `until ${dayName(ads.price!.date)}`]);
  if (kinds.has("maker")) parts.push(["makers' list prices", monthName(shop.market.lists.fetchedAt)]);
  if (parts.length === 1) return `${capital(parts[0].join(", "))}.`;
  const short = (what: string) => what.replace("US average prices", "US averages").replace("average prices in supermarket ads", "supermarket ads");
  return `${capital(parts.map(([what, when]) => `${short(what)} (${when})`).join(", "))}.`;
}

const find = (shop: Shop, ids: string[]) => ids.flatMap((id) => shop.byId.get(id) ?? []).filter((i) => i.price && !i.gone);

/** For a comparison all of them are needed. Without a price for one of them the pin waits. */
function findAll(shop: Shop, ids: string[]): Priced[] {
  const items = find(shop, ids);
  if (items.length < ids.length) throw new Error(`no price for ${ids.filter((id) => !items.some((i) => i.id === id)).join(", ")}`);
  return items;
}

const TEN = "10 g of protein";
const prices = (shop: Shop, title: string, items: Priced[]): Table => ({ title, head: TEN, rows: items.flatMap((i) => rowOf(i)), note: dated(items, shop) });

const averages = (shop: Shop) => `US average prices, ${monthName(shop.market.bls.latest)}.`;
const mixed = (shop: Shop) => `Groceries: US averages, ${monthName(shop.market.bls.latest)}. Packaged: middle list price.`;

const goal = (id: string) => GOALS.find((g) => g.id === id)!;

/** What each guide shows on its pin, from the same figures as its text. */
const GUIDES: Record<string, (shop: Shop) => Table> = {
  "100-grams-of-protein-a-day": (shop) => {
    const portions = portionsOf(shop);
    const parts = Object.entries(fillDay("ordinary", dayData(shop).portions, 100));
    const sum = parts.reduce((a, [id, n]) => a + portions[id].cents * n, 0);
    return {
      title: `100 grams of protein a day for ${dollars(sum)}`,
      head: "Price",
      rows: parts.map(([id, n]) => ({
        name: portions[id].name,
        note: `${amountText(portions[id], n)}: ${grams(portions[id].protein * n)} of protein`,
        value: unitPrice(portions[id].cents * n),
      })),
      note: averages(shop),
    };
  },
  "most-protein-for-a-dollar": (shop) => ({
    title: "The most protein for a dollar",
    head: "For a dollar",
    rows: averagesOf(shop)
      .slice(0, 6)
      .flatMap((i) => rowOf(i).map((r) => ({ ...r, value: `${Math.round(1000 / i.price!.per10)}\u00a0g` }))),
    note: averages(shop),
  }),
  "how-much-protein-and-what-it-costs": (shop) => {
    const { mix } = dayData(shop);
    return {
      title: "How much protein do you need a day?",
      head: "A day, from",
      rows: [120, 140, 160, 180, 200, 220].map((w) => {
        const { low, high } = gramsFor(w, goal("health"));
        return { name: `${w} pounds`, note: `${low} to ${high} grams a day`, value: costs(low, mix) };
      }),
      note: "The goal in the US Dietary Guidelines, with ordinary groceries.",
    };
  },
  "good-price-for-protein-powder": (shop) => ({
    title: "What to pay for protein powder, bars and shakes",
    head: "Good price",
    rows: (["whey-protein", "plant-protein", "protein-bars", "rtd-shakes"] as CategorySlug[]).flatMap((slug) => {
      const y = shop.yardsticks[slug];
      const { pack, short } = CATEGORY[slug];
      const at = (per10: number) => wholeDollars(roundDown((per10 * pack.servings * pack.protein) / 10));
      return y ? [{ name: short, note: `${pack.servings} ${pack.word.split(" ")[0]} with ${pack.protein} g. A deal at ${at(y.great)}`, value: at(y.good) }] : [];
    }),
    note: `Against list prices and warehouse clubs, ${monthName(shop.market.lists.fetchedAt)}.`,
  }),
  "protein-when-beef-is-expensive": (shop) =>
    prices(
      shop,
      "Cheaper protein than beef",
      find(shop, ["ground-beef", "pork-loin-chops-boneless", "chicken-breast-boneless-skinless", "large-eggs-dozen", "milk-2-percent-gallon", "black-beans-dry-2lb"]),
    ),
  "protein-after-training": (shop) => ({
    title: `25 grams of protein after training, ${inWords(waysOf(shop).length)} ways`,
    head: "Price",
    rows: waysOf(shop).map((p) => ({ name: p.name, note: amount(p), value: unitPrice(cents(p)) })),
    note: mixed(shop),
  }),
  "how-to-read-a-protein-label": () => ({
    title: "How to read a protein label",
    rows: [
      { name: "1. Protein ÷ weight of the serving", note: "For whey powder, three quarters or more is good" },
      { name: "2. The percentage beside the protein", note: "Should be about twice the grams. Collagen has 0%" },
      { name: "3. The first three ingredients", note: "Listed by weight, the largest first" },
      { name: "4. Protein × servings in the pack", note: "That is what you pay for, not the size of the tub" },
      { name: "5. Price ÷ all that protein × 10", note: "The price of 10 grams makes every pack comparable" },
    ],
    note: "With two example labels in the guide.",
  }),
  "why-is-protein-powder-so-expensive": () => ({
    title: "The same tub of whey at Costco, three Januaries",
    head: "On sale",
    rows: COSTCO.map((c) => ({ name: c.name, note: `${unitPrice((c.cents / COSTCO_GRAMS) * 10)} for 10 grams of protein`, value: dollars(c.cents) })),
    note: "Optimum Nutrition Gold Standard, 80 servings, January sale.",
  }),
  "one-gram-of-protein-per-pound": (shop) => ({
    title: "One gram of protein per pound? 0.73 did as much",
    head: "Less a month",
    rows: [140, 160, 180, 200, 220].map((w) => ({ name: `${w} pounds`, note: `${enough(w)} g a day, not ${w} g`, value: month(w, middleOf(shop, "whey-protein")) })),
    note: "49 training studies, reviewed in 2018. Saved on whey at list price.",
  }),
  "whey-isolate-or-concentrate": (shop) =>
    prices(shop, "Whey isolate or concentrate?", findAll(shop, ["nutricost-whey-protein-concentrate-5lb", "nutricost-whey-protein-isolate-unflavored"])),
  "are-protein-bars-and-shakes-worth-it": (shop) => ({
    title: `20 grams of protein, ${inWords(twenty(shop).length)} ways`,
    head: "Price",
    rows: twenty(shop).map(({ p, cents, kcal }) => ({ name: p.name, note: `about ${amountOf(p.count!, 20)}, ${kcal} calories`, value: unitPrice(cents) })),
    note: mixed(shop),
  }),
  "is-protein-powder-cheaper-than-eggs-or-chicken": (shop) =>
    prices(shop, "Eggs, chicken or whey: which protein is cheapest?", findAll(shop, ["large-eggs-dozen", "chicken-breast-boneless-skinless", "nutricost-whey-protein-concentrate-5lb"])),
  "protein-prices-ten-years": (shop) => ({
    title: "What 10 grams of protein cost in 2017, and now",
    head: "Now",
    rows: ["ground-beef", "ham-boneless", "chicken-breast", "eggs", "milk-whole", "dried-beans"].flatMap((id) => {
      const food = FOOD_BY_ID[id];
      const series = per10Series(food, shop.market.bls);
      if (!series) return [];
      const { now, start } = summary(series);
      const percent = change(now.cents, start.cents)!;
      return [{ name: food.name, note: `${unitPrice(start.cents!)} then, ${Math.abs(percent)}% ${percent < 0 ? "less" : "more"} now`, value: unitPrice(now.cents!) }];
    }),
    note: `January 2017 and ${monthName(shop.market.bls.latest)}. Bureau of Labor Statistics.`,
  }),
  "food-prices-1942-and-now": (shop) => {
    const { of } = thenAndNow(shop);
    return {
      title: "Food prices of 1942 in today's money",
      rows: ["eggs", "whole-chicken", "chuck-roast"].map(of).map((r) => ({
        name: `${r.name}, ${r.per}`,
        note: `${unitPrice(r.cents)} back then, ${dollars(r.now)} now`,
        value: dollars(r.then),
      })),
      note: "US averages. Photo: Jack Delano, 1940, Library of Congress.",
    };
  },
  "pea-soy-casein-or-whey": (shop) =>
    prices(
      shop,
      "Pea, casein, hemp or whey: what the protein costs",
      findAll(shop, ["naked-pea-protein-5lb", "nutricost-casein-protein-unflavored", "manitoba-harvest-hemp-yeah-max-protein-32oz", "nutricost-whey-protein-isolate-unflavored"]),
    ),
};

interface PhotoPin {
  width: number;
  height: number;
  path: string;
  title: string;
  text: (shop: Shop) => string[];
}

const IN_1942 = "/blog/food-prices-1942-and-now";

/** What the photos show and what it would cost now. The files are public/photos/pins/<name>.jpg. */
const PHOTOS: Record<string, PhotoPin> = {
  "eggs-1942": {
    width: 1080,
    height: 1350,
    path: IN_1942,
    title: "Eggs in a grocery warehouse in 1942: 46 cents a dozen",
    text: (shop) => {
      const { since, of } = thenAndNow(shop);
      return [
        "Washington, D.C., July 1942. He holds the eggs up to a lamp to look inside.",
        `A dozen cost 46 cents that month, or ${dollars(46.1 * since("1942-07"))} in today's money.`,
        `In ${monthName(shop.market.bls.latest)} the average was ${dollars(of("eggs").now)}.`,
        "The guide also has chicken, milk, bacon, beef and beans.",
        "Photo: Marjory Collins, Library of Congress.",
      ];
    },
  },
  "live-turkey-1940": {
    width: 1000,
    height: 1495,
    path: IN_1942,
    title: "A live turkey in a shop window, Norwich, Connecticut, 1940",
    text: (shop) => {
      const { since } = thenAndNow(shop);
      return [
        "November 1940. The poultry shop has a live turkey in the window, and a rabbit in the crate below it.",
        `Another butcher in town sold turkeys from 18 cents a pound and chickens for 19. That is ${dollars(18 * since("1940-11"))} and ${dollars(19 * since("1940-11"))} in today's money.`,
        "What food cost back then and what it costs now is in the guide.",
        "Photo: Jack Delano, Library of Congress.",
      ];
    },
  },
  "grand-grocery-1942": {
    width: 1000,
    height: 1500,
    path: IN_1942,
    title: "Grand Grocery in Lincoln, Nebraska, 1942: oranges for a penny",
    text: (shop) => {
      const { since } = thenAndNow(shop);
      return [
        "A color photo of 1942. Oranges are a penny, grapefruit a nickel.",
        `In today's money that is ${unitPrice(since(1942))} and ${dollars(5 * since(1942))}.`,
        "The guide has eggs, chicken, milk, bacon and beef of that year, next to today's prices.",
        "Photo: John Vachon, Library of Congress.",
      ];
    },
  },
  "store-window-1940": {
    width: 1000,
    height: 1500,
    path: IN_1942,
    title: "A grocery store window in Maine, December 1940",
    text: (shop) => {
      const { since } = thenAndNow(shop);
      return [
        "Bath, Maine. Pork loins 15 cents a pound, cooked hams 27, face rump 33, lamb legs 22.",
        `In today's money that is ${[15, 27, 33].map((c) => dollars(c * since("1940-12"))).join(", ")} and ${dollars(22 * since("1940-12"))}.`,
        "The guide compares the food prices of those years with today's.",
        "Photo: Jack Delano, Library of Congress.",
      ];
    },
  },
  "ground-beef-2011": {
    width: 1080,
    height: 1350,
    path: "/blog/protein-when-beef-is-expensive",
    title: "Ground beef for $1.99 a pound: a supermarket in March 2011",
    text: (shop) => [
      "A grocery store in Fairfax, Virginia. The US average for ground beef was $2.72 a pound that month.",
      `In ${monthName(shop.market.bls.latest)} it was ${dollars(perOne(shop.byId.get("ground-beef")!.price!))}.`,
      "The guide shows which protein costs less than beef now.",
      "Photo: Lance Cheung, USDA.",
    ],
  },
  "dried-beans": {
    width: 1080,
    height: 1350,
    path: "/blog/most-protein-for-a-dollar",
    title: "Dried beans have 97 grams of protein in a pound",
    text: (shop) => {
      const beans = thenAndNow(shop).of("dried-beans");
      return [
        `A pound of plain dried beans costs about ${dollars(beans.now)}. For 10 grams of protein that is ${unitPrice(beans.per10.now)}, less than almost anything else in the store.`,
        "The guide ranks groceries by the protein you get for a dollar.",
        "These are Good Mother Stallards. Photo: IndustriousFrog, Wikimedia Commons.",
      ];
    },
  },
};

/** Well-known foods from the list of the leanest, by the names people use. */
const LEAN: [id: string, name: string][] = [
  ["starkist-chunk-light-tuna-pouch-10pack", "Tuna in water"],
  ["frozen-raw-shrimp-2lb", "Shrimp"],
  ["nutricost-whey-protein-isolate-unflavored", "Whey isolate"],
  ["frozen-cod-fillets-2lb", "Cod"],
  ["deli-turkey-breast-sliced", "Sliced turkey breast"],
  ["fage-total-0-greek-yogurt-32oz", "Fat-free Greek yogurt"],
  ["chicken-breast-boneless-skinless", "Chicken breast"],
];

/** six different things: no brand's bars in two flavors, no beans in five colors */
function different(items: Priced[], count = 6): Priced[] {
  const seen = new Set<string>();
  return items.filter((i) => i.price && !seen.has(said(i)) && seen.add(said(i))).slice(0, count);
}

const cheapest = (items: Priced[]) =>
  `${items
    .slice(0, 3)
    .map((i) => `${said(i)} at ${unitPrice(i.price!.per10)}`)
    .join(", ")} for 10 grams of protein.`;

/** One photo of each food. A powder or a bar is shown as what it is, not as somebody's package. */
function twoPhotos(items: Priced[]): Photo[] {
  const photos = items.map((i) => foodPhoto(i.id) ?? AISLE_PHOTO[i.category]);
  return photos.filter((p, i) => photos.findIndex((other) => other.id === p.id) === i);
}

/** A pin that cannot be made today, because a price is missing, must not take the feeds with it. */
function build(planned: Planned, shop: Shop): Pin | null {
  try {
    return draw(planned, shop);
  } catch (error) {
    console.error(`pin ${planned.id}:`, error);
    return null;
  }
}

function draw(planned: Planned, shop: Shop): Pin | null {
  const { id, board, kind, of } = planned;
  const base = { id, board, date: dateOf(planned) };

  if (kind === "photo") {
    const photo = PHOTOS[of];
    if (!photo) return null;
    const { width, height, path, title } = photo;
    return { ...base, path, title, description: fit(...photo.text(shop)), picture: { form: "photo", file: `${of}.jpg`, width, height } };
  }

  if (kind === "guide") {
    const article = articleBySlug(of);
    const picture = GUIDES[of]?.(shop);
    return article && picture ? { ...base, path: articlePath(article), title: article.title, description: fit(article.lead(shop), article.description), picture: { form: "table", ...picture, photos: [GUIDE_PHOTO[of]] } } : null;
  }

  if (kind === "list") {
    const list = listBySlug(of);
    if (!list) return null;
    const ranked = rankList(list, shop);
    const items = different(ranked);
    const page = { ...base, path: `/best/${of}`, title: list.question };
    const more = "The whole list, with labels and prices, is on the page.";
    if (list.sort) {
      const lean = LEAN.flatMap(([product, name]) => {
        const item = shop.byId.get(product);
        return item && kcalPer10(item) != null ? [{ name, kcal: Math.round(kcalPer10(item)!) }] : [];
      }).sort((a, b) => a.kcal - b.kcal);
      return {
        ...page,
        description: fit(`Calories that come with 10 grams of protein: ${lean.map((l) => `${l.name.toLowerCase()} ${l.kcal}`).join(", ")}. Pure protein has 40.`, more),
        picture: {
          form: "table",
          title: list.title,
          head: "Calories",
          rows: lean.map((l) => ({ name: l.name, note: "with 10 grams of protein", value: String(l.kcal) })),
          note: "From nutrition labels and USDA FoodData Central. Pure protein has 40.",
          photos: [LIST_PHOTO[of]],
        },
      };
    }
    return { ...page, description: fit(`By price: ${cheapest(items)}`, list.intro(shop), more), picture: { form: "table", ...prices(shop, list.title, items), photos: [LIST_PHOTO[of]] } };
  }

  if (kind === "pair") {
    const pair = pairBySlug(of);
    const both = pair && pairItems(shop, pair);
    if (!both || !both.every((i) => i.price && !i.gone)) return null;
    const question = pairQuestion(both);
    const title = `${question} Which protein is cheaper?`;
    return {
      ...base,
      path: `/compare/${of}`,
      title: title.length <= MAX_TITLE ? title : question,
      description: fit(pairAnswer(both), pairCalories(both)),
      picture: { form: "table", ...prices(shop, question, both), photos: twoPhotos(both) },
    };
  }

  const c = categoryOf(of);
  if (!c) return null;
  const items = different(shop.items.filter((i) => i.category === of));
  if (items.length < 4) return null;
  return {
    ...base,
    path: `/category/${of}`,
    title: `${c.name}: which has the cheapest protein?`,
    description: fit(`The cheapest: ${cheapest(items)}`, c.intro, c.tips[0]),
    picture: { form: "table", ...prices(shop, `${c.name}: what the protein costs`, items), photos: [AISLE_PHOTO[c.slug]] },
  };
}

/** What protein cost last month: a new pin whenever the official prices of a month are out. */
function monthly(shop: Shop): Pin {
  const { bls } = shop.market;
  const month = monthName(bls.latest);
  const foods = averagesOf(shop);
  const { now, yearAgo } = summary(basketOf(bls));
  const percent = change(now.cents, yearAgo.cents);
  return {
    id: `prices-${bls.latest}`,
    board: "cheap-high-protein-foods",
    date: new Date(bls.fetchedAt),
    path: "/price-index",
    title: `Cheapest protein foods, ${month}`,
    description: fit(
      `What 10 grams of protein cost in US stores in ${month}: ${foods.slice(0, 5).map((i) => `${said(i)} ${unitPrice(i.price!.per10)}`).join(", ")}.`,
      percent == null ? null : `A mix of ten foods costs ${unitPrice(now.cents!)}, ${percent === 0 ? "the same as" : `${Math.abs(percent)}% ${percent > 0 ? "more" : "less"} than`} a year before.`,
      "From the average prices of the Bureau of Labor Statistics.",
    ),
    picture: {
      form: "table",
      title: `What 10 grams of protein cost in ${month}`,
      head: TEN,
      rows: foods.slice(0, 9).map((i) => ({ name: capital(said(i)), note: perUnit(perOne(i.price!), i.price!.food!.unit), value: unitPrice(i.price!.per10) })),
      note: "US average prices, Bureau of Labor Statistics.",
      photos: foods.flatMap((i) => foodPhoto(i.id) ?? []).slice(0, 1),
    },
  };
}

/** Where a pin's picture lies. */
export const pinPicture = ({ id, picture }: Pin) =>
  picture.form === "photo" ? { url: `/photos/pins/${picture.file}`, width: picture.width, height: picture.height } : { url: `/card/pin/${id}.png`, width: 1000, height: 1500 };

/** The pins that are out, newest first: what Pinterest gets to see. */
export function pinsSoFar(shop: Shop, now = new Date()): Pin[] {
  return [...(PLAN as Planned[]).filter((p) => dateOf(p) <= now).flatMap((p) => build(p, shop) ?? []), monthly(shop)].sort(
    (a, b) => b.date.getTime() - a.date.getTime(),
  );
}

/** One pin, also one that is still to come. */
export function pinById(id: string, shop: Shop): Pin | null {
  if (id.startsWith("prices-")) {
    const pin = monthly(shop);
    return pin.id === id ? pin : null;
  }
  const planned = (PLAN as Planned[]).find((p) => p.id === id);
  return planned ? build(planned, shop) : null;
}

export const allPins = (shop: Shop): Pin[] => (PLAN as Planned[]).flatMap((p) => build(p, shop) ?? []);

/** The calendar, without working out every pin. */
export const plannedPins = () => (PLAN as Planned[]).map((p) => ({ id: p.id, date: dateOf(p), pin: (shop: Shop) => build(p, shop) }));

/** Pinterest's app hides where a visitor came from, so the link says it. */
export const pinLink = (pin: Pin) => `${pin.path}?utm_source=pinterest&utm_medium=social&utm_campaign=pins&utm_content=${pin.id}`;

