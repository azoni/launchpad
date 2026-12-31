/** The few facts about the site itself that pages, feeds, structured data and pictures share. */

export const SITE = {
  name: "MacroMarket",
  slug: "macromarket",
  /** One setting for the address: change it on the server when the domain changes. */
  url: (process.env.NEXT_PUBLIC_APP_URL ?? "https://macromarket-app.netlify.app").replace(/\/$/, ""),
  title: "MacroMarket: the most protein for your money",
  tagline: "The unit price of protein",
  description:
    "What 10 grams of protein cost in groceries, powders, bars and shakes, worked out from official US prices, supermarket ads and makers' own list prices.",
  /** the day the texts of the site were written or last gone over */
  written: "2026-12-30",
  /** Amazon Associates tag */
  partnerTag: "macromarket-20",
} as const;

/** Set each address on the server once the account exists; an account without one is not shown. */
export const SOCIALS = [
  { name: "Instagram", url: process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? "https://www.instagram.com/macromarket.app/" },
  { name: "Pinterest", url: process.env.NEXT_PUBLIC_PINTEREST_URL },
  { name: "X", url: process.env.NEXT_PUBLIC_X_URL },
  { name: "Facebook", url: process.env.NEXT_PUBLIC_FACEBOOK_URL },
].filter((s): s is { name: string; url: string } => Boolean(s.url));

export const absolute = (path: string) => (path.startsWith("http") ? path : `${SITE.url}${path}`);
