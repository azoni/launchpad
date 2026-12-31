import { getShop } from "@/lib/catalog/shop";
import { feedEntries, rss } from "@/lib/feed";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";
export const revalidate = 3600;

export async function GET() {
  return rss({
    path: "/feed.xml",
    title: `${SITE.name}: what protein costs`,
    home: "/",
    description: "The cheapest protein in US supermarket ads every week, and guides to protein powder, bars, shakes and plain food, with prices for 10 grams of protein.",
    entries: feedEntries(await getShop()),
  });
}
