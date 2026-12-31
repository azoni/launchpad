import { FOOD_OF_PRODUCT } from "@/lib/market/foods";
import type { CategorySlug } from "@/lib/catalog/types";
import PACKS from "@/data/packPhotos.json";

/**
 * Photos of food. They come from Unsplash, whose license allows commercial use without naming the
 * photographer. The number is the photo's name there. Only the food itself is shown this way: a
 * product with a brand gets a photo of its own package (packPhotos.json) or none.
 */
export interface Photo {
  /** the number at Unsplash, or a file in public/photos */
  id: string;
  /** what one sees, for people who cannot */
  alt: string;
  /** what has to stay when the photo is cut to 4 by 3, and how close to go */
  focus?: { x: number; y: number; zoom?: number };
}

const CHICKEN_LEGS: Photo = { id: "1708782342351-74f02e9a16c4", alt: "Two raw chicken leg quarters on a stand" };
const DRUMSTICKS: Photo = { id: "1624364543842-b0472614eb68", alt: "Raw chicken drumsticks in a white dish" };
const THIGHS: Photo = { id: "1759493321741-883fbf9f433c", alt: "Raw chicken thighs on a wooden board" };
const BREAST: Photo = { id: "1633096013004-e2cb4023b560", alt: "Raw chicken breasts in a black dish", focus: { x: 0.3, y: 0.5, zoom: 1.7 } };
const WHOLE_CHICKEN: Photo = { id: "1672787153652-b3b9d92f3e8c", alt: "A raw whole chicken on a wooden board", focus: { x: 0.5, y: 0.5, zoom: 1.35 } };
const EGGS: Photo = { id: "1516448620398-c5f44bf9f441", alt: "Brown eggs in an open carton" };
const EGG_TRAY: Photo = { id: "1506976785307-8732e854ad03", alt: "Brown eggs in a tray, from above" };
const MILK: Photo = { id: "1634141510639-d691d86f47be", alt: "A bottle of milk and cookies on a table" };
const LOW_FAT_MILK: Photo = { id: "1550583724-b2692b85b150", alt: "Milk being poured into a glass" };
const GROUND_BEEF: Photo = { id: "1618788856642-8e491177d973", alt: "Raw ground beef in a tray" };
const LEAN_BEEF: Photo = { id: "1797674100246-16d03d015dcc", alt: "Raw ground beef, close up" };
const STEAK: Photo = { id: "1603048297172-c92544798d5a", alt: "Two raw steaks on a wooden board" };
const ROUND: Photo = { id: "1725657577987-63bb6d5029c7", alt: "A piece of raw beef being cut on a board" };
const CHOPS: Photo = { id: "1625144093498-bf62fca631c5", alt: "Two raw pork steaks on a round board", focus: { x: 0.62, y: 0.55, zoom: 1.5 } };
const PORK_ROAST: Photo = { id: "1769431752660-2739c38835bb", alt: "A raw pork roast being rubbed with garlic and herbs" };
const YOGURT: Photo = { id: "1571212515416-fef01fc43637", alt: "A bowl of plain yogurt with mint" };
const COTTAGE_CHEESE: Photo = { id: "1633035609244-1b0f2ca2874d", alt: "Fresh cheese curds in a glass bowl, eggs beside it" };
const DRIED_BEANS: Photo = { id: "1506620780696-e5cb6c54524e", alt: "Dried beans of many colors" };
const BLACK_BEANS: Photo = { id: "1647545401750-6dd5539879ac", alt: "A bowl of black beans" };
const RED_BEANS: Photo = { id: "1763368397625-32c8f75fed44", alt: "Dried red kidney beans" };
const PINTO_BEANS: Photo = { id: "1632754223987-a6916e6e721a", alt: "Dried pinto beans" };
const CHICKPEAS: Photo = { id: "1644432757699-bb5a01e8fb0e", alt: "A bowl of chickpeas" };
const LENTILS: Photo = { id: "1615485500551-a968b29b07fa", alt: "A bowl of red lentils" };
const EDAMAME: Photo = { id: "1563898655817-170c8a11efdf", alt: "Shelled edamame" };
const SOYBEANS: Photo = { id: "1639843606783-b2f9c50a7468", alt: "Dried soybeans" };
const PEANUTS: Photo = { id: "1596503799872-5c5f052c27b9", alt: "A bowl of peanuts" };
const TOFU: Photo = { id: "1722635940350-d1b2e5129379", alt: "Cubes of tofu" };
const SALMON: Photo = { id: "1599084993091-1cb5c0721cc6", alt: "A raw salmon fillet" };
const SHRIMP: Photo = { id: "1565680018434-b513d5e5fd47", alt: "A bowl of whole shrimp" };
const WHITE_FISH: Photo = { id: "1625416657473-afd80517ea87", alt: "Two raw white fish fillets on a slate board", focus: { x: 0.5, y: 0.2, zoom: 1.1 } };
const FISH_FILLETS: Photo = { id: "1633244092661-4519a1ffc67e", alt: "Two raw fish fillets on a board" };
const SCALLOPS: Photo = { id: "1779444142856-747cccbaf12d", alt: "Raw scallops in their shells" };
const MUSSELS: Photo = { id: "1602065538249-7f958ef7b356", alt: "Mussels" };
const POWDER: Photo = { id: "1693996046865-19217d179161", alt: "A scoop of protein powder" };
const MILK_POWDER: Photo = { id: "1593095948071-474c5cc2989d", alt: "A scoop in white powder" };
const PEAS: Photo = { id: "1590685006710-2b478c69b26b", alt: "Fresh peas in their pods" };
const BARS: Photo = { id: "1704650311540-e3b58fa6dc74", alt: "Protein bars cut into pieces" };
const SHAKE: Photo = { id: "1563417994892-38ee47f9d1f2", alt: "A hand holding a glass jar of white shake with a straw" };
const JERKY: Photo = { id: "1652209695374-7a91c243f12f", alt: "Beef jerky" };
const CANNED_FISH: Photo = { id: "1633442496335-af4d20202da3", alt: "An open can of sardines and a fork" };
const PEANUT_BUTTER: Photo = { id: "1615110250484-e8c3b151b957", alt: "Nut butter running into a jar" };
const CEREAL: Photo = { id: "1622542086073-dcdc3350cc2b", alt: "A bowl of granola" };
const CHEDDAR: Photo = { id: "1683314573422-649a3c6ad784", alt: "Two pieces of yellow cheese on a board" };

/** The plain foods, by their id in lib/market/foods. */
const FOODS: Record<string, Photo> = {
  "chicken-leg-quarters-10lb": CHICKEN_LEGS,
  "chicken-legs": { id: "1656412665049-52e33e42b9a6", alt: "A raw chicken leg", focus: { x: 0.42, y: 0.55, zoom: 1.45 } },
  "chicken-drumsticks": DRUMSTICKS,
  "chicken-thighs": THIGHS,
  "chicken-thighs-boneless": { id: "1604503468506-a8da13d82791", alt: "Raw boneless chicken on a wooden board" },
  "chicken-breast": BREAST,
  "whole-chicken": WHOLE_CHICKEN,
  "ground-turkey-93": { id: "1798628322243-9e24dff81955", alt: "Pale ground meat coming out of a butcher's grinder" },
  "whole-turkey": { id: "1606728035253-49e8a23146de", alt: "A roast turkey on a plate" },
  "ham-shank": { id: "1524438418049-ab2acb7aa48f", alt: "A ham, partly sliced, on a board" },
  "ham-boneless": { id: "1607756794535-ba48a526b73a", alt: "Slices and a piece of cooked ham on a wooden board" },
  "pork-shoulder": { id: "1612156502174-bbbad9882af2", alt: "Raw pork shoulder in pieces" },
  "pork-loin-roast": PORK_ROAST,
  "pork-tenderloin": { id: "1700137806109-8b762a0bac0a", alt: "Pieces of raw pork with pepper on a board" },
  "pork-chops": CHOPS,
  bacon: { id: "1630710979324-43f131046559", alt: "Strips of bacon" },
  "ground-beef": GROUND_BEEF,
  "ground-beef-lean": LEAN_BEEF,
  "round-roast": ROUND,
  "chuck-roast": { id: "1723893905879-0e309c2a8e06", alt: "Two pieces of raw beef with parsley" },
  "sirloin-steak": STEAK,
  eggs: EGGS,
  "milk-whole": MILK,
  "milk-low-fat": LOW_FAT_MILK,
  "greek-yogurt": YOGURT,
  "cottage-cheese": COTTAGE_CHEESE,
  cheddar: CHEDDAR,
  "dried-beans": DRIED_BEANS,
  pasta: { id: "1598720290281-9f26ae6d6f81", alt: "Dry pasta spirals" },
  bread: { id: "1598373182133-52452f7691ef", alt: "Sliced white bread" },
  rice: { id: "1705147289789-6df2593f1b1e", alt: "A glass bowl of white rice" },
  flour: { id: "1760445528355-19c965df8d4d", alt: "Flour being sifted into a bowl" },
};

/** Groceries of the catalog that are the same whoever sells them. */
const PRODUCTS: Record<string, Photo> = {
  "beef-eye-of-round-roast": ROUND,
  "pork-loin-chops-boneless": CHOPS,
  "pork-sirloin-roast-boneless": PORK_ROAST,
  "eighteen-large-eggs": EGG_TRAY,
  "large-eggs-60-count-case": EGG_TRAY,
  "nonfat-dry-milk-powder-2lb": MILK_POWDER,
  "red-lentils-dry-2lb": LENTILS,
  "black-beans-dry-2lb": BLACK_BEANS,
  "canned-black-beans-8pack": BLACK_BEANS,
  "kidney-beans-dry-2lb": RED_BEANS,
  "goya-pinto-beans-dry-4lb": PINTO_BEANS,
  "chickpeas-dry-2lb": CHICKPEAS,
  "canned-chickpeas-8pack": CHICKPEAS,
  "edamame-frozen-shelled-16oz": EDAMAME,
  "laura-soybeans-dry-5lb": SOYBEANS,
  "peanuts-dry-roasted-16oz": PEANUTS,
  "extra-firm-tofu-16oz": TOFU,
  "atlantic-salmon-fillet": SALMON,
  "frozen-raw-shrimp-2lb": SHRIMP,
  "frozen-cod-fillets-2lb": WHITE_FISH,
  "frozen-pollock-fillets-2lb": WHITE_FISH,
  "frozen-tilapia-fillets-2lb": FISH_FILLETS,
  "frozen-scallops-1lb": SCALLOPS,
  "frozen-mussels-2lb": MUSSELS,
};

export const AISLE_PHOTO: Record<CategorySlug, Photo> = {
  "whey-protein": POWDER,
  "plant-protein": PEAS,
  "protein-bars": BARS,
  "rtd-shakes": SHAKE,
  "jerky-meat-snacks": JERKY,
  "protein-cereal-snacks": CEREAL,
  "canned-seafood": CANNED_FISH,
  "seafood-whole": SALMON,
  "poultry-lean-meat": CHICKEN_LEGS,
  "eggs-dairy": EGGS,
  "greek-yogurt-cottage-cheese": YOGURT,
  "legumes-beans": DRIED_BEANS,
  "tofu-tempeh-soy": TOFU,
  "nut-seed-butters": PEANUT_BUTTER,
};

/** The guides, by slug. */
export const GUIDE_PHOTO: Record<string, Photo> = {
  "why-is-protein-powder-so-expensive": { id: "1693996046506-b6571eaa8259", alt: "Protein powder and a scoop beside a white bag" },
  "good-price-for-protein-powder": { id: "1693996045899-7cf0ac0229c7", alt: "A tub of protein powder with a scoop in front of it" },
  "protein-when-beef-is-expensive": STEAK,
  "protein-prices-ten-years": { id: "1604719312566-8912e9227c6a", alt: "The aisle of a supermarket" },
  "food-prices-1942-and-now": { id: "/photos/bath-maine-1940.jpg", alt: "A grocery store in Bath, Maine, in 1940, with its prices painted on signs in the window" },
  "most-protein-for-a-dollar": { id: "1579705745811-a32bef7856a3", alt: "Three wooden spoons with dried beans" },
  "is-protein-powder-cheaper-than-eggs-or-chicken": EGGS,
  "how-to-read-a-protein-label": { id: "1578916171728-46686eac8d58", alt: "Full shelves in a supermarket" },
  "whey-isolate-or-concentrate": POWDER,
  "pea-soy-casein-or-whey": PEAS,
  "are-protein-bars-and-shakes-worth-it": BARS,
  "how-much-protein-and-what-it-costs": BREAST,
  "100-grams-of-protein-a-day": YOGURT,
  "one-gram-of-protein-per-pound": { id: "1562771242-a02d9090c90c", alt: "Two dumbbells on a running track" },
  "protein-after-training": { id: "1701428178884-bc82b7037f6f", alt: "A hand holding a shaker with a pink shake" },
};

/** The best lists, by slug. */
export const LIST_PHOTO: Record<string, Photo> = {
  "cheapest-protein-overall": DRIED_BEANS,
  "cheapest-protein-powder": POWDER,
  "cheapest-vegan-protein": CHICKPEAS,
  "cheapest-protein-bars": BARS,
  "cheapest-protein-shakes": SHAKE,
  "cheapest-canned-fish-protein": CANNED_FISH,
  "high-protein-low-calorie": SHRIMP,
  "keto-protein-snacks": JERKY,
};

/** The pages that are not about one food, for the pictures beside a shared link. */
export const PAGE_PHOTO: Record<string, Photo> = {
  home: POWDER,
  "this-week": EGGS,
  checker: GUIDE_PHOTO["good-price-for-protein-powder"],
  "price-index": GUIDE_PHOTO["protein-prices-ten-years"],
  calculator: BREAST,
  deals: BARS,
  about: DRIED_BEANS,
  faq: GUIDE_PHOTO["how-to-read-a-protein-label"],
  coach: YOGURT,
  compare: CHICKEN_LEGS,
  guides: GUIDE_PHOTO["food-prices-1942-and-now"],
};

/** For the portions of the calculator that are not a food from the list above. */
const PORTIONS: Record<string, Photo> = { whey: POWDER, plant: PEAS, bar: BARS, shake: SHAKE };

/** The food itself, or null: a product with a brand is not shown with somebody else's. */
export const foodPhoto = (id: string): Photo | null => PRODUCTS[id] ?? FOODS[FOOD_OF_PRODUCT[id]?.food.id ?? id] ?? PORTIONS[id] ?? null;

/**
 * The package itself, taken by somebody who bought it, from Open Food Facts (CC BY-SA 3.0, which
 * asks for the name). Only photos that show the right product and nothing else.
 */
export const packPhoto = (id: string): string | null => (PACKS as Record<string, string>)[id] ?? null;

export const WIDTHS = [240, 520, 1040] as const;

function cut({ id, focus }: Photo, width: number, height: number, how: string): string {
  const where = focus ? `&crop=focalpoint&fp-x=${focus.x}&fp-y=${focus.y}&fp-z=${focus.zoom ?? 1}` : "";
  return `https://images.unsplash.com/photo-${id}?w=${width}&h=${height}&fit=crop${where}&${how}`;
}

/** The address of a photo in one of the widths above, cut to 4 by 3. */
export const photoUrl = (photo: Photo, width: (typeof WIDTHS)[number]) => (photo.id.startsWith("/") ? photo.id : cut(photo, width, (width * 3) / 4, "q=72&auto=format"));

/** The same photo in any shape, in a format that the pictures for shared links can be drawn with. */
export const photoJpeg = (photo: Photo, width: number, height: number) => cut(photo, Math.round(width), Math.round(height), "q=60&fm=jpg");
