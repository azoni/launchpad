import Link from "next/link";
import { Crumbs } from "@/components/site/Crumbs";
import { Helper } from "@/components/site/Helper";
import { getShop } from "@/lib/catalog/shop";
import { pageMeta } from "@/lib/seo";

export const revalidate = 3600;

export const metadata = pageMeta({
  title: "Ask the shopping helper",
  description:
    "Say what you need: a budget, a diet, no fridge, a long drive. The helper searches our prices and answers with the cheapest protein that fits.",
  path: "/coach",
  card: "page/coach",
});

export default async function CoachPage() {
  const { items } = await getShop();
  return (
    <div className="wrap">
      <Crumbs trail={[{ name: "Shopping helper", path: "/coach" }]} />
      <h1 className="mt-2 text-title">Ask the shopping helper</h1>
      <p className="prose-width mt-4 mb-8 text-[1.15rem]">
        Say what you need: a budget, a diet, no fridge, a long drive. The helper looks through our {items.length} foods and products and answers with the cheapest protein that fits.
      </p>
      <Helper />
      <p className="prose-width mt-10 text-[0.95rem] text-ink-soft">
        A computer program writes the answers and can be wrong, so check the label and the price. It gives no medical advice. What happens with your question is on the{" "}
        <Link href="/privacy" className="link">
          privacy page
        </Link>
        . If you would rather look yourself: <Link href="/products" className="link">all products</Link>, <Link href="/best" className="link">best lists</Link>.
      </p>
    </div>
  );
}
