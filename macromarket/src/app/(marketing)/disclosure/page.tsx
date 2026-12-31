import Link from "next/link";
import { Plain } from "@/components/site/Plain";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "How MacroMarket earns money",
  description: "MacroMarket takes part in the Amazon Associates program and earns a commission from qualifying purchases. What that means for you, and why it changes no ranking.",
  path: "/disclosure",
});

export default function DisclosurePage() {
  return (
    <Plain
      title="How MacroMarket earns money"
      path="/disclosure"
      lead={<p>As an Amazon Associate, we earn from qualifying purchases. If you click a link to Amazon here and buy something, Amazon pays us a small share of the price. You pay the same as without the link.</p>}
      parts={[
        {
          title: "Which links",
          text: (
            <p>
              Every button and link that leads to Amazon, and those to Whole Foods, whose online store is a part of Amazon. Links to makers' own shops, to Costco or Sam's Club and to our
              sources earn nothing.
            </p>
          ),
        },
        {
          title: "What it does not change",
          text: (
            <>
              <p>
                The order of our lists. It comes from one sum, the price divided by the protein in the pack, and{" "}
                <Link href="/about" className="link">
                  anyone can check it
                </Link>
                . The sum does not know whether a product has a link.
              </p>
              <p>No maker pays us, sends us free products or sees a page before it is published.</p>
            </>
          ),
        },
        {
          title: "The program",
          text: (
            <p>
              MacroMarket is a participant in the Amazon Services LLC Associates Program, an affiliate advertising program designed to provide a means for sites to earn advertising fees by
              advertising and linking to Amazon.com. Amazon and the Amazon logo are trademarks of Amazon.com, Inc. or its affiliates.
            </p>
          ),
        },
      ]}
    />
  );
}
