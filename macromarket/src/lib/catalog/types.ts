import type { PackProps } from "@/components/pack/Pack";

export type ProteinForm =
  | "powder"
  | "bar"
  | "rtd-shake"
  | "jerky-meat-snack"
  | "canned-seafood"
  | "yogurt-dairy"
  | "cereal-snack"
  | "nut-seed-butter"
  | "tofu-soy"
  | "whole-food";

export type DietTag =
  | "vegan"
  | "vegetarian"
  | "pescatarian"
  | "keto"
  | "low-carb"
  | "gluten-free"
  | "dairy-free"
  | "paleo"
  | "whole30";

export type CategorySlug =
  | "whey-protein"
  | "plant-protein"
  | "protein-bars"
  | "rtd-shakes"
  | "jerky-meat-snacks"
  | "canned-seafood"
  | "greek-yogurt-cottage-cheese"
  | "protein-cereal-snacks"
  | "nut-seed-butters"
  | "poultry-lean-meat"
  | "eggs-dairy"
  | "legumes-beans"
  | "tofu-tempeh-soy"
  | "seafood-whole";

/** What the label says about a product. Prices are kept apart, in lib/market. */
export interface Product {
  /** stable; used in addresses */
  id: string;
  name: string;
  brand: string | null;
  category: CategorySlug;
  form: ProteinForm;
  /** checked against the product's title on Amazon; null = we link to a search */
  asin: string | null;
  serving: string;
  servingGrams: number | null;
  /** grams of protein in one serving */
  protein: number;
  /** null when the maker does not publish it */
  kcal: number | null;
  /** servings in the whole pack */
  servings: number;
  diet: DietTag[];
  /** the drawing on our shelf */
  pack: PackProps;
  /** something worth knowing, written by hand */
  note?: string;
  /** a store brand: cheap in its own store, and only there */
  soldAt?: string;
  /** no longer made, in one sentence; the page stays, the rankings leave it out */
  gone?: string;
  /** the product to look at instead */
  see?: string;
}
