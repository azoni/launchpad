import file from "@/data/comparePairs.json";
import { unitPrice } from "@/lib/format";
import type { Priced } from "./prices";
import { fullName, kcalPer10 } from "./products";
import type { Shop } from "./shop";
import { capital, plural, said, spoken } from "./words";

type Pair = [string, string];
type Both = [Priced, Priced];

/** Comparisons people look for, chosen by hand. */
const CHOSEN: Pair[] = [
  ["chicken-breast-boneless-skinless", "large-eggs-dozen"],
  ["chicken-breast-boneless-skinless", "pork-tenderloin"],
  ["chicken-thighs", "chicken-breast-boneless-skinless"],
  ["ground-turkey-93-lean", "ground-beef-90-lean"],
  ["greek-yogurt", "cottage-cheese"],
  ["black-beans-dry-2lb", "large-eggs-dozen"],
  ["nutricost-whey-protein-concentrate-5lb", "nutricost-whey-protein-isolate-unflavored"],
  ["nutricost-casein-protein-unflavored", "nutricost-whey-protein-concentrate-5lb"],
  ["naked-pea-protein-5lb", "naked-whey-grass-fed-5lb"],
  ["optimum-nutrition-gold-standard-whey", "nutricost-whey-protein-concentrate-5lb"],
  ["quest-protein-bars-chocolate-chip", "david-protein-bar-chocolate-chip-12pack"],
  ["quest-protein-bars-chocolate-chip", "pure-protein-bars-chocolate-deluxe-12pack"],
  ["orgain-30-g-protein-shake-chocolate-fudge", "quest-45-g-protein-milkshake-chocolate"],
  ["premier-protein-shake-12pack", "fairlife-nutrition-plan-30g-12pack"],
  ["chomps-original-beef-sticks-12pack", "archer-mini-beef-sticks-original"],
  ["quest-protein-chips-nacho-8pack", "wilde-chicken-chips-himalayan-salt-8pack"],
  ["magic-spoon-protein-cereal", "ghost-protein-cereal-peanut-butter-10-8oz"],
];

export const compareSlug = ([a, b]: readonly [string, string]) => `${a}-vs-${b}`;

/** Chosen ones first, then the pairs the site has always had: their addresses stay. */
export const PAIRS: Pair[] = [...new Map([...CHOSEN, ...(file as Pair[])].map((p) => [compareSlug(p), p])).values()];

export const pairBySlug = (slug: string) => PAIRS.find((p) => compareSlug(p) === slug);

export const CHOSEN_COUNT = CHOSEN.length;

const chosen = new Set(CHOSEN.map(compareSlug));

export function pairItems(shop: Shop, pair: Pair): Both | null {
  const [a, b] = pair.map((id) => shop.byId.get(id));
  return a && b ? [a, b] : null;
}

/** What a pair is about: two sizes of eggs share one official price, so they are the same thing here. */
const topic = (both: Both) =>
  both
    .map((i) => i.price?.food?.id ?? i.id)
    .sort()
    .join(" ");

/** Search engines get the chosen comparisons, and of the others those that say something new about the price. */
export function worthFinding(pair: Pair, both: Both, shop: Shop): boolean {
  if (chosen.has(compareSlug(pair))) return true;
  if (!both.every((i) => i.price && !i.gone)) return false;
  const [one, other] = topic(both).split(" ");
  const first = PAIRS.find((p) => {
    const items = pairItems(shop, p);
    return items && topic(items) === topic(both);
  });
  return one !== other && first === pair;
}

export const pairsWith = (id: string) => PAIRS.filter((p) => p.includes(id));

/** Both names in a sentence; with their flavors only when nothing else tells the two apart. */
export function pairNames([a, b]: Both): [string, string] {
  const names: [string, string] = [said(a), said(b)];
  if (names[0] !== names[1]) return names;
  const longer: [string, string] = [spoken(a, false), spoken(b, false)];
  return longer[0] !== longer[1] ? longer : [fullName(a), fullName(b)];
}

/** "Bone-in chicken thighs or boneless chicken breast?" */
export const pairQuestion = (both: Both) => `${capital(pairNames(both).join(" or "))}?`;

const have = (name: string, one: string, many: string) => (plural(name) ? many : one);

/** Who wins on price, in one sentence made from the figures. */
export function pairAnswer(both: Both): string {
  const [a, b] = both;
  const [nameA, nameB] = pairNames(both);
  if (a.price && b.price) {
    const [low, high, lowName, highName] = a.price.per10 <= b.price.per10 ? [a, b, nameA, nameB] : [b, a, nameB, nameA];
    const [cheap, dear] = [unitPrice(low.price!.per10), unitPrice(high.price!.per10)];
    const less = Math.round((1 - low.price!.per10 / high.price!.per10) * 100);
    if (less < 3) return `Their protein costs ${cheap === dear ? `the same: ${cheap}` : `about the same: ${cheap} and ${dear}`} for 10 grams.`;
    return `${capital(lowName)} ${have(lowName, "is", "are")} the cheaper protein: 10 grams cost ${cheap}, against ${dear} from ${highName}. That is ${less}% less.`;
  }
  const known = a.price ? a : b.price ? b : null;
  if (known) return `We only have a price for ${known === a ? nameA : nameB}: ${unitPrice(known.price!.per10)} for 10 grams of protein.`;
  return "Neither of the two has an official average or a list price in its maker's own shop. The table shows what is in them.";
}

export function pairCalories(both: Both): string | null {
  const [a, b] = both;
  const [nameA, nameB] = pairNames(both);
  const ka = kcalPer10(a);
  const kb = kcalPer10(b);
  if (ka == null || kb == null) return null;
  const [lean, rich, low, high] = ka <= kb ? [nameA, nameB, ka, kb] : [nameB, nameA, kb, ka];
  if (high - low < 5) return `Both bring about ${Math.round((low + high) / 2)} calories with 10 grams of protein.`;
  return `10 grams of protein come with ${Math.round(low)} calories in ${lean} and with ${Math.round(high)} in ${rich}.`;
}
