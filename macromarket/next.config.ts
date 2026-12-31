import type { NextConfig } from "next";
import MOVED from "./src/data/moved.json";

/** The address the site had before it got a domain of its own. */
const FIRST_HOST = "macromarket-app.netlify.app";
const site = process.env.NEXT_PUBLIC_APP_URL;
const host = site ? new URL(site).host : FIRST_HOST;

const nextConfig: NextConfig = {
  // firebase-admin loads parts of itself while running, which a bundler cannot see. Left out of the
  // bundle, node_modules is traced into the function as a whole.
  serverExternalPackages: ["firebase-admin"],
  // The pictures for link previews and pins are drawn with these fonts and photos, read from disk.
  outputFileTracingIncludes: { "/card/**": ["./src/assets/fonts/*.ttf", "./public/photos/*.jpg"] },
  poweredByHeader: false,
  // No page is shown older than a day: the ads of a week end, and so does a sale at a club.
  expireTime: 24 * 60 * 60,
  async redirects() {
    return [
      // Old addresses, in search results and in other people's links, lead to the nearest page.
      ...Object.entries(MOVED).map(([source, destination]) => ({ source, destination, permanent: true })),
      // With a domain set in NEXT_PUBLIC_APP_URL the first address forwards to it. Not its /api: the
      // scheduled refresh may still ask there, and on the way to another host it would lose its key.
      ...(host === FIRST_HOST ? [] : [{ source: "/:path((?!api/).*)", has: [{ type: "host" as const, value: FIRST_HOST }], destination: `https://${host}/:path`, permanent: true }]),
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
