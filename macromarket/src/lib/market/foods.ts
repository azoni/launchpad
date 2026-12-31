import type { PackProps } from "@/components/pack/Pack";
import { USDA, type UsdaKey } from "./usda";

/**
 * Plain groceries with an official price: the monthly US average (BLS) and, for what is
 * advertised, the weekly supermarket ads (USDA). Protein comes from USDA FoodData Central for the
 * food as it is bought, with bone and other waste taken off.
 */

export type AdReportId = "chicken" | "turkey" | "pork" | "beef" | "eggs" | "dairy";

export const AD_REPORTS: Record<AdReportId, { url: string; name: string }> = {
  chicken: { url: "https://www.ams.usda.gov/mnreports/ams_2756.pdf", name: "Chicken" },
  turkey: { url: "https://www.ams.usda.gov/mnreports/ams_2867.pdf", name: "Turkey" },
  pork: { url: "https://www.ams.usda.gov/mnreports/ams_2868.pdf", name: "Pork" },
  beef: { url: "https://www.ams.usda.gov/mnreports/ams_3228.pdf", name: "Beef" },
  eggs: { url: "https://www.ams.usda.gov/mnreports/ams_2757.pdf", name: "Eggs" },
  dairy: { url: "https://www.ams.usda.gov/mnreports/dybretail.pdf", name: "Dairy" },
};

const LB = 453.592;
const OZ = LB / 16;

export type Aisle = "poultry" | "beef" | "pork" | "eggs-dairy" | "pantry";

export const AISLES: { id: Aisle; name: string }[] = [
  { id: "poultry", name: "Chicken and turkey" },
  { id: "pork", name: "Pork" },
  { id: "beef", name: "Beef" },
  { id: "eggs-dairy", name: "Eggs and dairy" },
  { id: "pantry", name: "Pantry" },
];

export interface Food {
  id: string;
  name: string;
  /** in a sentence about its price, when that price covers more than the product it is shown with */
  said?: string;
  aisle: Aisle;
  pack: PackProps;
  usda: UsdaKey;
  /** what one price buys: "a pound", "a dozen" */
  unit: string;
  /** the weight of that, as sold */
  grams: number;
  /** BLS average price series */
  series?: string;
  /** the row of the weekly ad report */
  ad?: { report: AdReportId; item: string; unit?: string; condition?: string; grade?: string };
  /**
   * Products of the catalog that are this food, and how many of `unit` one package holds. The
   * first one is the food's own page. A food without any gets a page under its own id.
   */
  catalog?: Record<string, number>;
  /** products of the list above whose table differs, such as skim milk */
  usdaOf?: Record<string, UsdaKey>;
  /** what one serving is; 4 oz raw when nothing is said */
  serving?: { label: string; grams: number };
  /** cheap per gram, but mostly starch: named apart so nobody lives on flour */
  grain?: boolean;
}

const lb = { unit: "a pound", grams: LB };
const EGG = { label: "1 large egg (50 g)", grams: 50 };
const CUP_OF_MILK = { label: "1 cup (244 g)", grams: 244 };

export const FOODS: Food[] = [
  // ---- Poultry
  {
    id: "chicken-leg-quarters-10lb", name: "Chicken leg quarters, 10 lb bag", aisle: "poultry", ...lb, usda: "chickenLeg",
    pack: { kind: "drumsticks", color: "red", label: "Leg quarters" },
    ad: { report: "chicken", item: "Leg Quarters, 10 Lbs or more" },
  },
  {
    id: "chicken-legs", name: "Chicken legs, bone in", aisle: "poultry", ...lb, usda: "chickenLeg",
    pack: { kind: "drumsticks", color: "red", label: "Chicken legs" }, series: "APU0000706212",
  },
  {
    id: "chicken-drumsticks", name: "Chicken drumsticks, family pack", aisle: "poultry", ...lb, usda: "chickenDrumstick",
    pack: { kind: "drumsticks", color: "red", label: "Drumsticks" },
    ad: { report: "chicken", item: "Drumsticks, Value" }, catalog: { "chicken-drumsticks": 1 },
  },
  {
    id: "chicken-thighs", name: "Chicken thighs, bone in, family pack", aisle: "poultry", ...lb, usda: "chickenThigh",
    pack: { kind: "breast", color: "red", label: "Thighs" },
    ad: { report: "chicken", item: "Thighs, Value" },
  },
  {
    id: "chicken-thighs-boneless", name: "Chicken thighs, boneless", aisle: "poultry", ...lb, usda: "chickenThighMeat",
    pack: { kind: "breast", color: "red", label: "Boneless thighs" },
    ad: { report: "chicken", item: "Thighs, Boneless/Skinless, Value" }, catalog: { "chicken-thighs-boneless-skinless": 1 },
  },
  {
    id: "chicken-breast", name: "Chicken breast, boneless", aisle: "poultry", ...lb, usda: "chickenBreast",
    pack: { kind: "breast", color: "red", label: "Chicken breast" }, series: "APU0000FF1101",
    ad: { report: "chicken", item: "Breast, Boneless/Skinless, Value" }, catalog: { "chicken-breast-boneless-skinless": 1 },
  },
  {
    id: "whole-chicken", name: "Whole chicken", aisle: "poultry", ...lb, usda: "chickenWhole",
    pack: { kind: "wholebird", color: "red", label: "Whole chicken" }, series: "APU0000706111",
    ad: { report: "chicken", item: "Whole Bagged Fryer" },
  },
  {
    id: "ground-turkey-93", name: "Ground turkey, 93% lean", aisle: "poultry", ...lb, usda: "groundTurkey93",
    pack: { kind: "mince", color: "red", label: "Ground turkey" },
    ad: { report: "turkey", item: "Ground Turkey (93%), 1-2 Lbs" }, catalog: { "ground-turkey-93-lean": 1 },
  },
  {
    id: "whole-turkey", name: "Whole turkey, frozen", aisle: "poultry", ...lb, usda: "turkeyWhole",
    pack: { kind: "wholebird", color: "red", label: "Whole turkey" },
    ad: { report: "turkey", item: "Whole Turkey < 16 Lbs", condition: "Frozen" },
  },
  // ---- Pork
  {
    id: "ham-shank", name: "Ham shank, bone in", aisle: "pork", ...lb, usda: "hamShank",
    pack: { kind: "ham", color: "red", label: "Ham shank" },
    ad: { report: "pork", item: "Ham Shank, Bone-In" },
  },
  {
    id: "pork-shoulder", name: "Pork shoulder (butt), bone in", aisle: "pork", ...lb, usda: "porkShoulder",
    pack: { kind: "ham", color: "red", label: "Pork shoulder" },
    ad: { report: "pork", item: "Butt Roast, Bone-In, Regular" },
  },
  {
    id: "pork-loin-roast", name: "Pork loin roast, boneless", aisle: "pork", ...lb, usda: "porkLoin",
    pack: { kind: "chop", color: "red", label: "Pork loin" },
    ad: { report: "pork", item: "Loin Roast, Boneless, Regular" },
  },
  {
    id: "pork-tenderloin", name: "Pork tenderloin", aisle: "pork", ...lb, usda: "porkTenderloin",
    pack: { kind: "chop", color: "red", label: "Tenderloin" },
    ad: { report: "pork", item: "Tenderloin, Fresh, Regular" }, catalog: { "pork-tenderloin": 1 },
  },
  {
    id: "pork-chops", name: "Pork chops, boneless", aisle: "pork", ...lb, usda: "porkChop",
    pack: { kind: "chop", color: "red", label: "Pork chops" }, series: "APU0000704212",
    ad: { report: "pork", item: "CC Loin Chops, Boneless, Value" }, catalog: { "pork-loin-chops-boneless": 1 },
  },
  {
    id: "ham-boneless", name: "Ham, boneless", aisle: "pork", ...lb, usda: "hamBoneless",
    pack: { kind: "ham", color: "red", label: "Ham" }, series: "APU0000704312",
    ad: { report: "pork", item: "Ham, Boneless, Whole" },
  },
  {
    id: "bacon", name: "Bacon, sliced", aisle: "pork", ...lb, usda: "bacon",
    pack: { kind: "jerky", color: "red", label: "Bacon" }, series: "APU0000704111",
    ad: { report: "pork", item: "Sliced Bacon, 1-2 Lbs" }, serving: { label: "3 slices, raw (84 g)", grams: 84 },
  },
  // ---- Beef
  {
    id: "ground-beef", name: "Ground beef", aisle: "beef", ...lb, usda: "groundBeef80",
    pack: { kind: "mince", color: "red", label: "Ground beef" }, series: "APU0000703112",
    ad: { report: "beef", item: "Ground Beef 80-89%, 2-4 Lbs" },
  },
  {
    id: "ground-beef-lean", name: "Ground beef, lean", aisle: "beef", ...lb, usda: "groundBeef90",
    pack: { kind: "mince", color: "red", label: "Lean ground beef" }, series: "APU0000703113",
    ad: { report: "beef", item: "Ground Beef 90% or More, 1-2 Lbs" }, catalog: { "ground-beef-90-lean": 1 },
  },
  {
    id: "round-roast", name: "Round roast", aisle: "beef", ...lb, usda: "beefRound",
    pack: { kind: "steak", color: "red", label: "Round roast" }, series: "APU0000703311",
    ad: { report: "beef", item: "Eye of Round Roast, Regular" }, catalog: { "beef-eye-of-round-roast": 1 },
  },
  {
    id: "chuck-roast", name: "Chuck roast, boneless", aisle: "beef", ...lb, usda: "beefChuck",
    pack: { kind: "steak", color: "red", label: "Chuck roast" }, series: "APU0000703213",
    ad: { report: "beef", item: "Chuck Roast, Boneless, Regular" },
  },
  {
    id: "sirloin-steak", name: "Sirloin steak", aisle: "beef", ...lb, usda: "beefSirloin",
    pack: { kind: "steak", color: "red", label: "Sirloin" }, series: "APU0000703613",
    ad: { report: "beef", item: "Top Sirloin Steak, Boneless, Regular" }, catalog: { "top-sirloin-steak": 1 },
  },
  // ---- Eggs and dairy
  {
    id: "eggs", name: "Large eggs", aisle: "eggs-dairy", unit: "a dozen", grams: 24 * OZ, usda: "egg",
    pack: { kind: "eggs", color: "sky", label: "Eggs" }, series: "APU0000708111",
    ad: { report: "eggs", item: "Large White, 12" },
    catalog: { "large-eggs-dozen": 1, "eighteen-large-eggs": 1.5, "large-eggs-60-count-case": 5 }, serving: EGG,
  },
  {
    id: "milk-whole", name: "Whole milk", aisle: "eggs-dairy", unit: "a gallon", grams: 3904, usda: "milkWhole",
    pack: { kind: "jug", color: "red", label: "Whole milk" }, series: "APU0000709112",
    catalog: { "whole-milk-gallon": 1 }, serving: CUP_OF_MILK,
  },
  {
    id: "milk-low-fat", name: "Low-fat and skim milk", aisle: "eggs-dairy", unit: "a gallon", grams: 3904, usda: "milkLowFat",
    pack: { kind: "jug", color: "blue", label: "Low-fat milk" }, series: "APU0000FJ1101",
    ad: { report: "dairy", item: "Milk, All Fat Tests", unit: "Gallon" },
    catalog: { "milk-2-percent-gallon": 1, "fat-free-skim-milk-gallon": 1 }, serving: CUP_OF_MILK,
    usdaOf: { "fat-free-skim-milk-gallon": "milkSkim" },
  },
  {
    id: "greek-yogurt", name: "Greek yogurt, 32 oz tub", aisle: "eggs-dairy", unit: "a 32 oz tub", grams: 32 * OZ, usda: "greekYogurt",
    pack: { kind: "cup", color: "blue", label: "Greek yogurt" },
    ad: { report: "dairy", item: "Yogurt, Greek", unit: "32 oz" }, serving: { label: "3/4 cup (170 g)", grams: 170 },
  },
  {
    id: "cottage-cheese", name: "Cottage cheese, 24 oz tub", aisle: "eggs-dairy", unit: "a 24 oz tub", grams: 24 * OZ, usda: "cottageCheese",
    pack: { kind: "cottage", color: "teal", label: "Cottage cheese" },
    ad: { report: "dairy", item: "Cottage Cheese", unit: "24 oz" }, serving: { label: "1/2 cup (113 g)", grams: 113 },
  },
  {
    id: "cheddar", name: "Cheddar cheese", aisle: "eggs-dairy", ...lb, usda: "cheddar",
    pack: { kind: "cheese", color: "blue", label: "Cheddar" }, series: "APU0000710212",
    ad: { report: "dairy", item: "Cheese, Natural Varieties", unit: "1 lb Block" },
    catalog: { "sharp-cheddar-block-8oz": 0.5 }, serving: { label: "1 oz (28 g)", grams: 28.35 },
  },
  // ---- Pantry
  {
    id: "dried-beans", name: "Dried beans", said: "dried beans", aisle: "pantry", ...lb, usda: "beans",
    pack: { kind: "beans", color: "green", label: "Dried beans" }, series: "APU0000714233",
    catalog: { "black-beans-dry-2lb": 2, "kidney-beans-dry-2lb": 2, "goya-pinto-beans-dry-4lb": 4 }, serving: { label: "1/4 cup dry (48 g)", grams: 48 },
  },
  {
    id: "pasta", name: "Pasta", aisle: "pantry", ...lb, usda: "pasta", grain: true,
    pack: { kind: "pasta", color: "navy", label: "Pasta" }, series: "APU0000701322", serving: { label: "2 oz dry (56 g)", grams: 56 },
  },
  {
    id: "bread", name: "White bread", aisle: "pantry", ...lb, usda: "bread", grain: true,
    pack: { kind: "loaf", color: "red", label: "Bread" }, series: "APU0000702111", serving: { label: "2 slices (57 g)", grams: 57 },
  },
  {
    id: "rice", name: "White rice", aisle: "pantry", ...lb, usda: "rice", grain: true,
    pack: { kind: "rice", color: "teal", label: "Rice" }, series: "APU0000701312", serving: { label: "1/4 cup dry (45 g)", grams: 45 },
  },
  {
    id: "flour", name: "All-purpose flour", aisle: "pantry", ...lb, usda: "flour", grain: true,
    pack: { kind: "pouch", color: "sky", label: "Flour" }, series: "APU0000701111", serving: { label: "1/4 cup (30 g)", grams: 30 },
  },
];

export const FOOD_BY_ID: Record<string, Food> = Object.fromEntries(FOODS.map((f) => [f.id, f]));

/** product → its food and how many units one package holds */
export const FOOD_OF_PRODUCT: Record<string, { food: Food; units: number }> = Object.fromEntries(
  FOODS.flatMap((food) =>
    Object.entries(food.catalog ?? { [food.id]: 1 }).map(([id, units]) => [id, { food, units }]),
  ),
);

/** the product page of a food */
export const foodPage = (food: Food) => `/food/${Object.keys(food.catalog ?? {})[0] ?? food.id}`;

/** grams of protein in one unit as bought, after bone and waste */
export function proteinIn(food: Food): number {
  const facts = USDA[food.usda];
  return (food.grams * (1 - facts.refuse / 100) * facts.protein) / 100;
}

/** calories in one unit as bought, after bone and waste */
export function caloriesIn(food: Food): number {
  const facts = USDA[food.usda];
  return (food.grams * (1 - facts.refuse / 100) * facts.kcal) / 100;
}

/**
 * Asked for together with the food prices, to compare them over decades: all consumer prices as
 * one index, what a factory worker earns in an hour, and a cut only the guide to 1942 needs.
 */
export const BESIDES = { inflation: "CUUR0000SA0", pay: "CES3000000008", roundSteak: "APU0000703511" } as const;

/** One question to the Bureau holds at most 25 series. */
export const BLS_SERIES = [...FOODS.flatMap((f) => (f.series ? [f.series] : [])), ...Object.values(BESIDES)];
