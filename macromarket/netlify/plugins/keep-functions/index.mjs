import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * `netlify deploy --build` packs the functions, uploads the pages and only then the packed functions.
 * When the pages take longer than two minutes, it calls the packages outdated and packs again, but
 * without the settings of the Next.js plugin. The server then finds none of its files, and every page
 * answers with an error. So the packages of this build count as fresh for an hour.
 */
export const onPostBuild = async ({ constants }) => {
  if (!constants.IS_LOCAL) return; // Netlify's own servers upload right away
  const file = join(constants.FUNCTIONS_DIST, "manifest.json");
  const manifest = JSON.parse(await readFile(file, "utf8"));
  const names = manifest.functions.map((f) => f.name);
  if (!names.includes("___netlify-server-handler")) throw new Error("The server of the site is not among the packed functions.");
  await writeFile(file, JSON.stringify({ ...manifest, timestamp: Date.now() + 60 * 60 * 1000 }));
  console.log(`Kept for an hour: ${names.join(", ")}`);
};
