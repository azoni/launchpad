import { getShop } from "@/lib/catalog/shop";
import { FOODS, proteinIn } from "@/lib/market/foods";
import { pointsOf } from "@/lib/market/bls";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";
export const revalidate = 86400;

/** The whole price index as a table: one line per food and month. */
export async function GET() {
  const { market } = await getShop();
  const lines = ["month,food,unit,price_usd,protein_g_per_unit,usd_per_10g_protein,bls_series"];
  for (const food of FOODS) {
    const series = food.series && market.bls.series[food.series];
    if (!series) continue;
    const grams = proteinIn(food);
    for (const { month, price } of pointsOf(series)) {
      lines.push([month, `"${food.name}"`, `"${food.unit}"`, price.toFixed(3), grams.toFixed(1), ((price * 10) / grams).toFixed(4), food.series].join(","));
    }
  }
  return new Response(`${lines.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `inline; filename="macromarket-protein-price-index-${market.bls.latest}.csv"`,
      Link: `<${SITE.url}/price-index>; rel="canonical"`,
    },
  });
}
