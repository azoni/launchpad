import type { Row } from "@/lib/og";
import { dollars, grams, monthName, shortDay, unitPrice, whole, wholeDollars } from "@/lib/format";
import { shopUrl } from "@/lib/market/lists";
import { CATEGORY } from "./categories";
import { clubPrice, dealPrice, roundDown } from "./clubs";
import type { Price, Priced } from "./prices";
import { fullName, kcalPer10 } from "./products";
import type { Shop } from "./shop";
import type { Product } from "./types";
import { judge, typical, type Level } from "./yardstick";

/** How prices and products are put into words, the same way on every page. */

/** "Quest Protein Bar, Cookies & Cream" without the pack size in brackets */
export const shortName = (item: Product) => fullName(item).replace(/\s*\([^)]*\)$/, "");

/** "a 32 oz tub", "an 8 oz block"; "18 eggs" stays */
const withArticle = (size: string) => (/(bag|tub|carton|can|block|pack)$/.test(size) ? `${/^(8|11|18)\b/.test(size) ? "an" : "a"} ${size}` : size);

/** In a sentence: "boneless chicken breast" for "Chicken breast, boneless". Brands stay as they are. */
export function spoken(item: Product, container = true): string {
  const name = shortName(item);
  if (item.brand) return name;
  const [head, ...rest] = name.split(", ");
  const before: string[] = [];
  let after = "";
  for (const part of rest) {
    if (part === "family pack") continue;
    if (/^\d.* (bag|tub|carton|can|block)$/.test(part)) after = container ? ` in ${withArticle(part)}` : "";
    else before.push(part === "bone in" ? "bone-in" : part);
  }
  const first = /^(Greek|Cheddar|Atlantic|Alaska)/.test(head) ? head : head[0].toLowerCase() + head.slice(1);
  return `${before.length ? `${before.join(" ")} ` : ""}${first}${after}`;
}

/**
 * In a sentence about its price, which seldom depends on the flavor: "Quest Protein Bars". The
 * official price of dried beans is not only for the black ones either.
 */
export const said = (item: Priced): string => item.price?.food?.said ?? (item.brand ? spoken(item).split(", ")[0] : spoken(item, false));

export const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

/** "$4.02 a pound", "62¢ a pound", "$5.57 for a 32 oz tub" */
export const perUnit = (cents: number, unit: string) => `${unitPrice(cents)} ${/^a (pound|dozen|gallon)$/.test(unit) ? "" : "for "}${unit}`;

/** the pack size in brackets: "12-pack", "5 lb" */
export const packSize = (item: Priced) => item.name.match(/\(([^)]+)\)$/)?.[1] ?? null;

/** What the price of a plain food buys: "a pound", or "2 lb bag" for a product that is a bag of two. */
const bought = (price: Price, item: Priced) => (price.units === 1 ? price.food!.unit : withArticle(packSize(item) ?? "the pack"));

/** "US average", "this week's ads", "ads until Dec 31" */
const collected = (price: Price) => (price.kind !== "ads" ? "US average" : price.over ? `ads until ${shortDay(price.date)}` : "this week's ads");

/** Beside the price of the package. */
export function priceNote(price: Price, item: Priced): string {
  if (price.kind === "maker") return price.maker!.pack ? `maker's price, ${price.maker!.pack}` : "maker's list price";
  return `${bought(price, item)}, ${collected(price)}`;
}

/** The price in a sentence: "$4.02 a pound, US average", "$35.49, maker's list price" */
export const priceText = (price: Price, item: Priced) =>
  price.kind === "maker" ? `${dollars(price.cents)}, ${priceNote(price, item)}` : `${perUnit(price.cents, bought(price, item))}, ${collected(price)}`;

/**
 * What a food costs now and, when it is on sale, what it costs otherwise: "$2.23 a pound in this
 * week's ads, usually $4.02". An ad within five percent of the usual price is no sale.
 */
export function priceNow(item: Priced): string | null {
  const { ad, price } = item;
  if (!ad) return price && priceText(price, item);
  const usual = price?.kind === "average" && ad.cents < price.cents * 0.95 ? `, usually ${unitPrice(price.cents)}` : "";
  return `${perUnit(ad.cents, bought(ad, item))} in ${collected(ad)}${usual}`;
}

/** One line on where a price comes from and how old it is. */
export function priceSource(price: Price): string {
  if (price.kind === "maker") return `list price in the maker's own shop, checked ${shortDay(price.date)}`;
  if (price.kind === "average") return `US average in stores, ${monthName(price.date)}, Bureau of Labor Statistics`;
  return `average in supermarket ads that ${price.over ? "ran" : "run"} until ${shortDay(price.date)}, USDA`;
}

export const makerLink = (item: Priced) =>
  item.price?.maker ? { href: shopUrl(item.price.maker), host: item.price.maker.host.replace(/^www\./, "") } : null;

/** How a packaged product's list price compares with others of its kind. */
export function levelOf(item: Priced, shop: Shop): Level | null {
  const y = shop.yardsticks[item.category];
  return y && item.price?.kind === "maker" ? judge(item.price.per10, y) : null;
}

/** The price of its protein beside the middle one of its kind, in percent: -39 is 39% cheaper. */
export function besideTypical(item: Priced, shop: Shop): number | null {
  const y = shop.yardsticks[item.category];
  return y && item.price?.kind === "maker" ? Math.round((item.price.per10 / typical(y) - 1) * 100) : null;
}

/** "39% cheaper than a typical protein bar", for the same amount of protein. */
export function besideText(item: Priced, shop: Shop): string | null {
  const percent = besideTypical(item, shop);
  if (percent == null) return null;
  const one = `a typical ${CATEGORY[item.category].typical}`;
  if (Math.abs(percent) < 3) return `about the price of ${one}`;
  return `${Math.abs(percent)}% ${percent < 0 ? "cheaper" : "more expensive"} than ${one}`;
}

/** "None of the other 21 is", "1 of the 22 is", "3 of the 22 are" */
export const countOf = (n: number, all: string) => `${n || "None"} of the ${all} ${n > 1 ? "are" : "is"}`;

/**
 * The most a pack should cost, in cents: the deal price where a club sells this kind (`store` names
 * the club it is measured by), otherwise a good price among its competitors.
 */
export function payAtMost(item: Priced, shop: Shop): { cents: number; text: string; store: string | null } | null {
  const cents = dealPrice(item);
  if (cents) return { cents, text: wholeDollars(cents), store: clubPrice(item.category, item.brand)!.item.store };
  const y = shop.yardsticks[item.category];
  if (!y || item.total <= 0) return null;
  const good = roundDown((y.good * item.total) / 10);
  return { cents: good, text: wholeDollars(good), store: null };
}

/** What it costs, short: "$4.02 a pound", "$35.49 list price" */
export const priceShort = (price: Price, item: Priced) => (price.kind === "maker" ? `${dollars(price.cents)} list price` : perUnit(price.cents, bought(price, item)));

/** A product as one line of a table on a picture; none without a price. */
export function rowOf(item: Priced, week = false): Row[] {
  const price = week ? item.ad : item.price;
  return price ? [{ name: capital(said(item)), note: priceShort(price, item), value: unitPrice(price.per10) }] : [];
}

/** Several, and nothing twice: a list of five sorts of dried beans says little. */
export function rowsOf(items: Priced[], count: number, week = false): Row[] {
  const seen = new Set<string>();
  return items
    .flatMap((item) => rowOf(item, week))
    .filter((r) => !seen.has(r.name) && seen.add(r.name))
    .slice(0, count);
}

/** "eggs cost", "milk costs" */
export const plural = (name: string) => /(eggs|beans|thighs|legs|quarters|drumsticks|chops|lentils|peas|chickpeas|bars|chips|sticks|shakes|puffs|bites|fillets|nuggets|thins|tenderloins)( in a .*)?$/i.test(name);

/** What a product costs and what is in it, in two or three sentences made from its figures. */
export function describe(item: Priced, shop: Shop): string {
  const name = spoken(item, false);
  const { price, ad } = item;
  const label = `One serving, ${item.serving}, has ${grams(item.protein)} of protein${item.kcal == null ? "" : ` and ${item.kcal} calories`}.`;

  if (item.gone) return `${item.gone} ${label}`;

  if (price && price.kind !== "maker") {
    const first =
      price.kind === "average"
        ? `${capital(name)} ${plural(name) ? "cost" : "costs"} ${perUnit(price.cents, bought(price, item))} on average in US stores, which makes ${unitPrice(price.per10)} for 10 grams of protein.`
        : `Supermarkets ${price.over ? "advertised" : "advertise"} ${name} at ${perUnit(price.cents, bought(price, item))} ${price.over ? `until ${shortDay(price.date)}` : "this week"}, which makes ${unitPrice(price.per10)} for 10 grams of protein.`;
    const second = price.kind === "average" && ad ? ` Stores that have ${plural(name) ? "them" : "it"} on sale this week ask ${unitPrice(ad.cents)}, or ${unitPrice(ad.per10)}.` : "";
    return `${first}${second} ${label}`;
  }

  if (price) {
    const y = shop.yardsticks[item.category];
    const place = y
      ? ` ${countOf(y.prices.filter((p) => p < price.per10 - 0.05).length, `${y.prices.length} list prices we track for ${CATEGORY[item.category].name.toLowerCase()}`)} lower.`
      : "";
    return `10 grams of protein from ${name} cost ${unitPrice(price.per10)} at the maker's list price of ${dollars(price.cents)}.${place} ${label}`;
  }

  const limit = payAtMost(item, shop);
  const pack = item.servings > 1 ? ` The whole pack${packSize(item) ? ` (${packSize(item)})` : ""} holds ${whole(item.total)} grams.` : "";
  return `${capital(name)}: ${label[0].toLowerCase()}${label.slice(1)}${pack}${limit ? ` For that much protein, ${limit.text} or less is a ${limit.store ? "deal" : "good price"}.` : ""}`;
}

/** What the calories say: mostly protein, or mostly something else. */
export function leanness(item: Priced): string | null {
  const kcal = kcalPer10(item);
  if (kcal == null) return null;
  if (kcal <= 60) return "almost pure protein";
  if (kcal <= 90) return "lean";
  if (kcal <= 140) return "some fat or carbohydrate with it";
  if (kcal <= 220) return "as much energy from fat and carbohydrate as from protein, or more";
  return "mostly fat or carbohydrate";
}
