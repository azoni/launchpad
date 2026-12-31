import type { MetadataRoute } from "next";
import { absolute, SITE } from "@/lib/site";

/**
 * Everybody may read everything except the admin side: being read and quoted, by search engines and
 * by AI assistants, is what the site wants. A crawler that finds its own name ignores the general
 * rule, so each group repeats what is closed.
 */
const CLOSED = ["/api/", "/admin"];

const CRAWLERS = [
  // search
  "Googlebot",
  "Googlebot-Image",
  "Bingbot",
  "Applebot",
  "DuckDuckBot",
  "YandexBot",
  // assistants that look something up for a person
  "OAI-SearchBot",
  "ChatGPT-User",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "DuckAssistBot",
  "Amazonbot",
  "Meta-ExternalFetcher",
  "MistralAI-User",
  // language models that learn from the web
  "GPTBot",
  "ClaudeBot",
  "anthropic-ai",
  "Google-Extended",
  "Applebot-Extended",
  "Meta-ExternalAgent",
  "cohere-ai",
  "CCBot",
  "Bytespider",
  // previews of shared links
  "facebookexternalhit",
  "Twitterbot",
  "LinkedInBot",
  "Slackbot",
  "Pinterestbot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: ["*", ...CRAWLERS].map((userAgent) => ({ userAgent, allow: "/", disallow: CLOSED })),
    sitemap: absolute("/sitemap.xml"),
    host: SITE.url,
  };
}
