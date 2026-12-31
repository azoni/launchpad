import { getShop, weekOf } from "@/lib/catalog/shop";
import { proteinIn } from "@/lib/market/foods";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";
export const revalidate = 3600;

/** The newest supermarket ads as a table; its last columns say when they end. */
export async function GET() {
  const shop = await getShop();
  const lines = ["food,unit,ad_price_usd,stores,last_week_usd,last_year_usd,protein_g_per_unit,usd_per_10g_protein,ads_from,ads_to"];
  for (const { food, item } of weekOf(shop).lines) {
    const ads = item.ad!.ads!;
    if (!ads.now) continue;
    const grams = proteinIn(food);
    lines.push(
      [
        `"${food.name}"`,
        `"${food.unit}"`,
        ads.now.price.toFixed(2),
        ads.now.stores,
        ads.lastWeek?.price.toFixed(2) ?? "",
        ads.lastYear?.price.toFixed(2) ?? "",
        grams.toFixed(1),
        ((ads.now.price * 10) / grams).toFixed(4),
        ads.from,
        ads.to,
      ].join(","),
    );
  }
  return new Response(`${lines.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `inline; filename="macromarket-supermarket-ads-${shop.market.ads.to}.csv"`,
      Link: `<${SITE.url}/this-week>; rel="canonical"`,
    },
  });
}
