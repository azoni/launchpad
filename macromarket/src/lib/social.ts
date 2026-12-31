import type { Shop } from "@/lib/catalog/shop";
import { weekOf } from "@/lib/catalog/shop";
import { perOne } from "@/lib/catalog/prices";
import { capital, perUnit, plural, spoken } from "@/lib/catalog/words";
import { dayRange, shortDay, unitPrice } from "@/lib/format";
import { SITE } from "@/lib/site";

/** One ready-made post about this week's ads: a picture and the words beside it. */
export interface WeekPost {
  picture: string;
  /** the news in two sentences */
  opening: string;
  /** for Instagram */
  caption: string;
  /** for X, with the address */
  short: string;
  /** when the prices in it stop being true */
  until: string;
}

const QUESTIONS = [
  "What are you cooking this week?",
  "What does it cost where you live?",
  "Would you buy it, or is it chicken again?",
  "What is the best price you have seen lately?",
  "How do you cook yours?",
];

/** Written from the figures, a little different every week. Null while no ads are running. */
export function weekPost(shop: Shop): WeekPost | null {
  const { running, lines } = weekOf(shop);
  if (!running) return null;
  const [a, b, c] = lines;
  const { to } = shop.market.ads;
  const week = Math.floor(Date.parse(to) / (7 * 24 * 60 * 60 * 1000));
  const first = capital(spoken(a.item, false));
  const price = perUnit(perOne(a.item.ad!), a.food.unit);
  const ten = unitPrice(a.item.ad!.per10);
  const next = `${spoken(b.item, false)} at ${unitPrice(b.item.ad!.per10)} and ${spoken(c.item, false)} at ${unitPrice(c.item.ad!.per10)}`;
  const are = plural(first) ? "are" : "is";
  const openings = [
    `${first} ${are} ${price} in this week's supermarket ads. That makes ${ten} for 10 grams of protein, and nothing else comes close. Next: ${next}.`,
    `The cheapest protein in this week's ads: ${spoken(a.item, false)} at ${price}, or ${ten} for 10 grams. Then ${next}.`,
    `We went through this week's supermarket ads again. 10 grams of protein cost ${ten} from ${spoken(a.item, false)}, which ${are} ${price} on average. After that come ${next}.`,
  ];
  const opening = openings[week % openings.length];
  return {
    picture: "/card/post/this-week.png",
    opening,
    caption: `${opening}\n\nAverage US prices, ads until ${shortDay(to)}, from the USDA's weekly survey.\n\n${QUESTIONS[week % QUESTIONS.length]}`,
    short: `Cheapest protein in this week's supermarket ads: ${spoken(a.item, false)}, ${price}. That's ${ten} for 10 grams. All ${lines.length} foods: ${SITE.url.replace(/^https:\/\//, "")}/this-week`,
    until: to,
  };
}

export const weekNote = (shop: Shop) => `Average prices in US supermarket ads, ${dayRange(shop.market.ads.from, shop.market.ads.to)}. Source: USDA.`;
