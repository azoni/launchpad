import localFont from "next/font/local";

/**
 * Both typefaces ship with the site (SIL Open Font License, see src/assets/fonts), so a build never
 * waits for a font service. Archivo is cut at its narrowest width, Public Sans at reading weights.
 *
 * Until they have arrived, the text stands in a font of the device that globals.css scales to the
 * same width. Without that every headline wraps differently and the page jumps when it loads.
 */
export const archivo = localFont({
  src: "../assets/fonts/archivo-tag.woff2",
  weight: "600 900",
  variable: "--font-archivo",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Tag Arial", "Tag Roboto", "Arial Narrow", "sans-serif"],
});

export const publicSans = localFont({
  src: "../assets/fonts/public-sans.woff2",
  weight: "400 700",
  variable: "--font-public",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Read Arial", "Read Roboto", "system-ui", "sans-serif"],
});
