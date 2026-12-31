import type { Source } from "./nutrition";

/** Where prices and protein values come from: named the same way on every page. */
export const DATA_SOURCES = {
  averages: { name: "Bureau of Labor Statistics: average retail prices of food in the US", url: "https://www.bls.gov/cpi/data.htm" },
  ads: {
    name: "USDA Agricultural Marketing Service: weekly supermarket ads for chicken, turkey, eggs, beef, pork and dairy",
    url: "https://www.ams.usda.gov/market-news/grocerystore",
  },
  nutrients: { name: "USDA FoodData Central: protein and calories in plain food", url: "https://fdc.nal.usda.gov/" },
} satisfies Record<string, Source>;
