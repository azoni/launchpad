/** Keeps the questions to the shopping helper with their cost, for the admin page. Never throws. */
import { FieldValue } from "firebase-admin/firestore";
import { priceUSD } from "@/lib/claude/cost";
import { getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { within } from "@/lib/within";

export async function logChat(args: {
  prompt: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
}): Promise<void> {
  try {
    const db = getAdminDb();
    if (!db) return;
    const costUSD = Number(
      priceUSD(args.model, args.inputTokens, args.outputTokens).toFixed(6),
    );
    const entry = {
      prompt: args.prompt.slice(0, 300),
      model: args.model,
      inputTokens: args.inputTokens,
      outputTokens: args.outputTokens,
      totalTokens: args.inputTokens + args.outputTokens,
      costUSD,
      ts: FieldValue.serverTimestamp(),
    };
    await within(5_000, db.collection(COLLECTIONS.chatLogs).add(entry));
  } catch {
    /* never fail a chat because of logging */
  }
}
