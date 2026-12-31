/** The dashboard all Launchpad apps share: visits, and what language models cost. Its key stays on the server. */
const DASHBOARD = "https://azoni-mcp.onrender.com";

export const APP = "macromarket";

export async function report(path: "/launchpad/view" | "/activity/log", body: Record<string, unknown>, patience: number) {
  const key = process.env.MCP_ADMIN_KEY;
  if (!key) return;
  await fetch(DASHBOARD + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(patience),
  }).catch(() => {});
}
