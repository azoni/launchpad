import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { Crumbs } from "@/components/site/Crumbs";
import { Questions } from "@/components/site/Questions";
import { siteQuestions } from "@/lib/catalog/questions";
import { getShop } from "@/lib/catalog/shop";
import { faqJsonLd, pageMeta } from "@/lib/seo";

export const revalidate = 3600;

export const metadata = pageMeta({
  title: "Questions about protein and its price",
  description:
    "What is the cheapest protein right now? Is powder cheaper than chicken? How much protein do you need? Short answers, worked out from current US prices.",
  path: "/faq",
  card: "page/faq",
});

export default async function FaqPage() {
  const shop = await getShop();
  const { prices, protein, site } = siteQuestions(shop);

  return (
    <div className="wrap">
      <Crumbs trail={[{ name: "Questions and answers", path: "/faq" }]} />
      <h1 className="mt-2 text-title">Questions and answers</h1>
      <p className="prose-width mt-4 text-[1.15rem]">
        The numbers in the answers come from our price data and change with it. More on the method is on the page{" "}
        <Link href="/about" className="link">
          how we work out prices
        </Link>
        .
      </p>
      <div className="stack mt-12">
        <Questions items={prices} title="Prices" id="prices" jsonLd={false} />
        <Questions items={protein} title="Protein" id="protein" jsonLd={false} />
        <Questions items={site} title="This site" id="site" jsonLd={false} />
      </div>
      <JsonLd data={faqJsonLd([...prices, ...protein, ...site])} />
    </div>
  );
}
