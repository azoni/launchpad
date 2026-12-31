import { absolute, SITE } from "@/lib/site";

/**
 * Tells Bing, DuckDuckGo, Yandex and others that pages changed, so that they look again soon. The
 * key stands in public/ under its own name, which proves that the site is ours.
 */
export const INDEXNOW_KEY = "a7f3c9e14b8d42f6a0e5c7b91d6f8203";

/** Never fails the caller. Returns whether the list was accepted. */
export async function submitToIndexNow(paths: string[]): Promise<boolean> {
  if (!paths.length) return false;
  try {
    const response = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: new URL(SITE.url).host,
        key: INDEXNOW_KEY,
        keyLocation: absolute(`/${INDEXNOW_KEY}.txt`),
        urlList: [...new Set(paths)].slice(0, 10_000).map(absolute),
      }),
      signal: AbortSignal.timeout(5_000),
    });
    return response.ok;
  } catch {
    return false;
  }
}
