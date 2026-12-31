/**
 * Once after a go-live: tells Bing, DuckDuckGo and the other search engines in IndexNow about every
 * page in the live sitemap. Without --send it only shows what it would send.
 *
 *   NEXT_PUBLIC_APP_URL=https://the-live-address tsx scripts/announce.ts [--send]
 */
import { INDEXNOW_KEY, submitToIndexNow } from "@/lib/indexnow";
import { absolute, SITE } from "@/lib/site";

async function main() {
  const [key, sitemap] = await Promise.all([fetch(absolute(`/${INDEXNOW_KEY}.txt`)), fetch(absolute("/sitemap.xml"))]);
  if (!key.ok || (await key.text()).trim() !== INDEXNOW_KEY) throw new Error(`${SITE.url} does not serve its IndexNow key`);
  if (!sitemap.ok) throw new Error(`the sitemap answered ${sitemap.status}`);
  const pages = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]));
  const strangers = pages.filter((p) => p.origin !== new URL(SITE.url).origin);
  if (strangers.length) throw new Error(`the sitemap names another address: ${strangers[0]}`);
  console.log(`${pages.length} pages on ${SITE.url}`);
  if (!process.argv.includes("--send")) return console.log("Nothing was sent. Add --send to tell the search engines.");
  console.log((await submitToIndexNow(pages.map((p) => p.pathname))) ? "Accepted." : "Not accepted.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
