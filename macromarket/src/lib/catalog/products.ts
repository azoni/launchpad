import file from "@/data/products.json";
import { FOOD_OF_PRODUCT, FOODS, proteinIn, type Aisle, type Food } from "@/lib/market/foods";
import { USDA } from "@/lib/market/usda";
import type { CategorySlug, DietTag, Product } from "./types";

const AISLE_CATEGORY: Record<Aisle, CategorySlug> = {
  poultry: "poultry-lean-meat",
  beef: "poultry-lean-meat",
  pork: "poultry-lean-meat",
  "eggs-dairy": "eggs-dairy",
  pantry: "legumes-beans",
};
const AISLE_DIET: Record<Aisle, DietTag[]> = {
  poultry: ["dairy-free", "gluten-free", "keto", "low-carb"],
  beef: ["dairy-free", "gluten-free", "keto", "low-carb"],
  pork: ["dairy-free", "gluten-free", "keto", "low-carb"],
  "eggs-dairy": ["vegetarian", "gluten-free"],
  pantry: ["vegan", "vegetarian", "dairy-free"],
};
const RAW = { label: "4 oz raw, without bone (113 g)", grams: 113.4 };

/** Plain food: the label is USDA's table, applied to what one buys. */
function plainFood(food: Food, id: string, units: number, listed?: Product): Product {
  const facts = USDA[food.usdaOf?.[id] ?? food.usda];
  const serving = food.serving ?? RAW;
  const eaten = food.grams * units * (1 - facts.refuse / 100);
  const category =
    food.id === "greek-yogurt" || food.id === "cottage-cheese" ? "greek-yogurt-cottage-cheese" : AISLE_CATEGORY[food.aisle];
  return {
    id,
    name: food.name,
    brand: null,
    category,
    form: "whole-food",
    asin: null,
    diet: food.id === "rice" ? [...AISLE_DIET.pantry, "gluten-free"] : AISLE_DIET[food.aisle],
    pack: food.pack,
    ...listed,
    serving: serving.label,
    servingGrams: Math.round(serving.grams),
    protein: Math.round((serving.grams * facts.protein) / 10) / 10,
    kcal: Math.round((serving.grams * facts.kcal) / 100),
    servings: Math.round((eaten / serving.grams) * 10) / 10,
  };
}

const listed = file as Product[];
const known = new Set(listed.map((p) => p.id));

export const PRODUCTS: Product[] = [
  ...listed.map((p) => {
    const plain = FOOD_OF_PRODUCT[p.id];
    return plain ? plainFood(plain.food, p.id, plain.units, p) : p;
  }),
  ...FOODS.filter((food) => !food.catalog && !known.has(food.id)).map((food) => plainFood(food, food.id, 1)),
];

export const PRODUCT_BY_ID = new Map(PRODUCTS.map((p) => [p.id, p]));

export const allAsins = () => PRODUCTS.flatMap((p) => (p.asin ? [p.asin] : []));

/** grams of protein in the whole pack */
export function packProtein(p: Product): number {
  const plain = FOOD_OF_PRODUCT[p.id];
  return plain ? proteinIn(plain.food) * plain.units : p.servings * p.protein;
}

/** calories that come with 10 grams of protein: 44 for pure whey isolate, 120 for whole eggs */
export const kcalPer10 = (p: Product) => (p.kcal == null ? null : (p.kcal / p.protein) * 10);

/** share of the weight that is protein, 0 to 1 */
export const proteinShare = (p: Product) => (p.servingGrams ? p.protein / p.servingGrams : null);

/** "Quest Protein Bars, Chocolate Chip Cookie Dough (12-pack)" */
export function fullName(p: Product): string {
  if (!p.brand || p.name.startsWith(p.brand)) return p.name;
  // "Ora Organic" and "Organic Plant-Based Protein" share a word
  const last = p.brand.split(" ").at(-1)!;
  return `${p.brand} ${p.name.startsWith(`${last} `) ? p.name.slice(last.length + 1) : p.name}`;
}
