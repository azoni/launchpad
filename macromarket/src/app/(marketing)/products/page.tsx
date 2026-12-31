import { AmazonNote } from "@/components/AmazonNote";
import { Aisles } from "@/components/photo/Aisles";
import { ProductFinder } from "@/components/product/ProductFinder";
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
      <p className="prose-width mt-4 text-[1.15rem]">
        {shop.items.length} foods and products, the cheapest protein first. You start with powders, bars and shakes; choose another aisle for meat, eggs, beans and the rest. Prices are
        the maker's own, or the US average for groceries. Where there is none, the last column says at which price the pack is a deal.
      </p>
      <AmazonNote className="prose-width mt-3 mb-7" />
      <ProductFinder rows={shop.items.map((i) => rowOf(i, shop))} aisles={CATEGORIES.map(({ slug, short }) => ({ slug, name: short }))} />
      <section aria-labelledby="aisles" className="mt-20">
        <h2 id="aisles" className="text-head">
          By aisle
        </h2>
        <Aisles shop={shop} className="mt-5" />
      </section>
    </div>
  );
}
