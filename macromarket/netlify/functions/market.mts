/**
 * Looks for new prices twice a day. Each source gets a request of its own, so that a slow one
 * cannot use up the time of the others. What happened is written down for the admin page.
 */
const TASKS = ["ads", "bls", "lists", "amazon"];

export default async function market() {
  const key = process.env.ADMIN_KEY;
  const site = process.env.URL;
  if (!key || !site) {
    console.error("market: ADMIN_KEY or URL is not set, nothing was refreshed");
    return;
  }
  await Promise.all(
    TASKS.map(async (task) => {
      try {
        const response = await fetch(`${site}/api/admin/market?task=${task}`, {
          method: "POST",
          headers: { Authorization: `Bearer ${key}` },
          signal: AbortSignal.timeout(28_000),
        });
        console.log(`market, ${task}:`, response.status, (await response.text()).slice(0, 600));
      } catch (error) {
        console.error(`market, ${task}:`, error);
      }
    }),
  );
}

// 10 or 11 in the morning and 4 or 5 in the afternoon on the US East Coast: the supermarket survey
// comes out on Friday during the day, the monthly averages at half past eight in the morning
export const config = { schedule: "0 15,21 * * *" };
