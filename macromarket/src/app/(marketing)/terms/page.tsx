import Link from "next/link";
import { Plain } from "@/components/site/Plain";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Terms of use",
  description: "What you can rely on when you use MacroMarket, what you cannot, and how you may use the data.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <Plain
      title="Terms of use"
      path="/terms"
      lead={<p>MacroMarket is free. By using it you agree to what stands here.</p>}
      parts={[
        {
          title: "Prices",
          text: (
            <>
              <p>
                Our prices are averages, advertised prices and makers' list prices from the day they were checked. They are not offers. What you pay is the price the seller shows when you
                buy.
              </p>
              <p>We work with care, but we give no guarantee that every price, label or calculation is right, and we are not liable for a purchase made because of one.</p>
            </>
          ),
        },
        {
          title: "Not medical advice",
          text: (
            <p>
              Nothing here is medical or dietary advice, and that includes the protein calculator and the shopping helper. If you have an illness, are pregnant or take medicine, ask a
              doctor or a registered dietitian before you change what you eat.
            </p>
          ),
        },
        {
          title: "The shopping helper",
          text: <p>A computer program writes its answers. It can be wrong. Check the label and the price before you buy.</p>,
        },
        {
          title: "Names and pictures",
          text: (
            <p>
              Brand and product names belong to their owners. We use them to say which product a number is about; none of these companies is connected to MacroMarket. Photos of
              packages come from{" "}
              <a href="https://world.openfoodfacts.org/" rel="noopener" className="link">
                Open Food Facts
              </a>{" "}
              under the license{" "}
              <a href="https://creativecommons.org/licenses/by-sa/3.0/" rel="license noopener" className="link">
                CC BY-SA 3.0
              </a>
              , photos of food from Unsplash.
            </p>
          ),
        },
        {
          title: "Using our data",
          text: (
            <p>
              You may use the numbers from the{" "}
              <Link href="/price-index" className="link">
                price index
              </Link>{" "}
              under the license{" "}
              <a href="https://creativecommons.org/licenses/by/4.0/" rel="license noopener" className="link">
                CC BY 4.0
              </a>
              : name MacroMarket and link to it.
            </p>
          ),
        },
        { title: "Changes", text: <p>We may change these terms. The version on this page is the one that applies.</p> },
      ]}
    />
  );
}
