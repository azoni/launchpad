import { ProductFinder } from "@/components/product/ProductFinder";
import { AisleSigns } from "@/components/shelf/AisleSigns";
import { Crumbs } from "@/components/site/Crumbs";
import { CATEGORIES } from "@/lib/catalog/categories";
import { rowOf } from "@/lib/catalog/rows";
import { getShop } from "@/lib/catalog/shop";
import { pageMeta } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata() {
  const { items } = await getShop();
  return pageMeta({
    title: `${items.length} protein foods and products, sorted by price`,
    description:
      "Groceries, protein powders, bars, shakes, jerky and snacks: search by name, aisle and diet, and sort by the price of 10 grams of protein or by calories.",
    path: "/products",
  });
}

export default async function ProductsPage() {
  const shop = await getShop();
  return (
    <div className="wrap">
      <Crumbs trail={[{ name: "Products", path: "/products" }]} />
      <h1 className="mt-2 text-title">All products</h1>
      <p className="prose-width mt-4 mb-7 text-[1.15rem]">
        {shop.items.length} foods and products, the cheapest protein first. Groceries carry the US average price, packaged products the maker's own list price. Where there is
        none, the tag says at which price the pack is a deal.
      </p>
      <ProductFinder rows={shop.items.map((i) => rowOf(i, shop))} aisles={CATEGORIES.map(({ slug, short }) => ({ slug, name: short }))} />
      <section aria-labelledby="aisles" className="mt-20">
        <h2 id="aisles" className="text-head">
          By aisle
        </h2>
        <AisleSigns shop={shop} className="mt-5" />
      </section>
    </div>
  );
}
