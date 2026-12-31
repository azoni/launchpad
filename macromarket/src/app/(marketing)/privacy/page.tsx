import { Plain } from "@/components/site/Plain";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Privacy",
  description: "What MacroMarket stores when you visit: counts of pages and clicks, questions to the shopping helper, and an e-mail address only if you give it to us.",
  path: "/privacy",
});

const POSTHOG = Boolean(process.env.NEXT_PUBLIC_POSTHOG_KEY);
const GOOGLE = Boolean(process.env.NEXT_PUBLIC_GA_ID || process.env.NEXT_PUBLIC_ADSENSE_ID);

export default function PrivacyPage() {
  return (
    <Plain
      title="Privacy"
      path="/privacy"
      lead={<p>You need no account, and we sell no data. This is everything the site stores.</p>}
      parts={[
        {
          title: "Visits and clicks",
          text: (
            <>
              <p>
                We count how often a product page is opened and how often a link to Amazon is clicked, with the product and the time. We do not store who it was. One count per visit also
                goes to azoni.ai, which runs this site.
              </p>
              {POSTHOG && (
                <p>
                  To see which pages are useful we use PostHog. It stores a random number in your browser to tell visits apart, and records the pages you open and the kind of device you
                  use.
                </p>
              )}
              {GOOGLE && <p>Google Analytics or Google ads may run on this site and set cookies of their own.</p>}
              <p>Our host, Netlify, keeps technical logs with IP addresses for a short time to run and protect the site.</p>
            </>
          ),
        },
        {
          title: "Checker and calculator",
          text: <p>What you type into the price checker, the protein calculator and the price fields on product pages stays in your browser. If you share a result, the numbers are in the link you send.</p>,
        },
        {
          title: "Shopping helper",
          text: (
            <p>
              Your question goes to Anthropic, the company whose language model writes the answer. We store the beginning of the question, without your name or address, to see what people
              look for. Please do not write anything private or about your health into it.
            </p>
          ),
        },
        {
          title: "Amazon",
          text: <p>When you click a link to Amazon, Amazon can set cookies and knows that you came from here. From then on Amazon's own privacy notice applies.</p>,
        },
        {
          title: "E-mail",
          text: (
            <p>
              If you sign up for e-mails, we store your address for that purpose only. You can{" "}
              <a href="/unsubscribe" className="link">
                sign off
              </a>{" "}
              at any time.
            </p>
          ),
        },
        {
          title: "Questions",
          text: (
            <p>
              You want to know what is stored, or have it deleted?{" "}
              <a href="https://azoni.ai/contact" className="link">
                Write to us at azoni.ai
              </a>
              .
            </p>
          ),
        },
      ]}
    />
  );
}
