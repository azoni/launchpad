import localFont from "next/font/local";

/**
 * The typeface ships with the site (SIL Open Font License, see src/assets/fonts), so a build never
 * waits for a font service.
 *
 * Until it has arrived, the text stands in a font of the device that globals.css scales to the
 * same width. Without that every headline wraps differently and the page jumps when it loads.
 */
export const publicSans = localFont({
  src: "../assets/fonts/public-sans.woff2",
  weight: "400 700",
  variable: "--font-public",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Read Arial", "Read Roboto", "system-ui", "sans-serif"],
});
