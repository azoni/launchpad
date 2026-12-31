import { APP, report } from "@/lib/dashboard";

/** Dollars for a million tokens. */
const PRICING: Record<string, { in: number; out: number }> = {
  "claude-haiku-5-5": { in: 0.1, out: 0.5 },
  "claude-haiku-4-5": { in: 1.0, out: 5.0 },
  "claude-sonnet-4-6": { in: 3.0, out: 15.0 },
};

export function priceUSD(model: string, inputTokens: number, outputTokens: number): number {
  const p = PRICING[model] ?? PRICING["claude-haiku-5-5"];
  return (inputTokens * p.in + outputTokens * p.out) / 1_000_000;
}

/** Puts one call and what it cost on the shared dashboard. */
export const logLlmCall = (call: { title: string; description: string; model: string; inputTokens: number; outputTokens: number }) =>
  report(
    "/activity/log",
    {
      type: "llm_call",
      title: call.title,
      source: `launchpad:${APP}`,
      description: call.description.slice(0, 200),
      model: call.model,
      tokens: { input: call.inputTokens, output: call.outputTokens, total: call.inputTokens + call.outputTokens },
      cost: Number(priceUSD(call.model, call.inputTokens, call.outputTokens).toFixed(6)),
    },
    6_000,
  );
