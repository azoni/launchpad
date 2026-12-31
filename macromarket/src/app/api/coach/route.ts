import Anthropic from "@anthropic-ai/sdk";
import { FieldValue } from "firebase-admin/firestore";
import { after } from "next/server";
import { CATEGORIES, categoryOf } from "@/lib/catalog/categories";
import { facts, findProducts, type Wish } from "@/lib/catalog/find";
import { getShop, weekOf, type Shop } from "@/lib/catalog/shop";
import type { DietTag } from "@/lib/catalog/types";
import { shortName } from "@/lib/catalog/words";
import { logLlmCall } from "@/lib/claude/cost";
import { getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { shortDay, unitPrice } from "@/lib/format";
import { GOALS } from "@/lib/nutrition";
import { A_DAY, allow, visitorOf } from "@/lib/rateLimit";
import { logChat } from "@/lib/stats/log";
import { within } from "@/lib/within";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MODEL = "claude-haiku-5-5";

// What it may cost: a limit per visitor and for all together (in memory, per server), and one for the whole day.
const PER_VISITOR_A_MINUTE = 8;
const PER_VISITOR_A_DAY = 100;
const ALL_A_MINUTE = 40;
const ALL_A_DAY = 3000;
/** rounds of looking something up before it has to answer */
const ROUNDS = 4;

const DIETS: DietTag[] = ["vegan", "vegetarian", "pescatarian", "keto", "low-carb", "gluten-free", "dairy-free", "paleo", "whole30"];
const range = (id: string) => {
  const g = GOALS.find((x) => x.id === id)!;
  return g.low === g.high ? `${g.low}` : `${g.low} to ${g.high}`;
};

const SYSTEM = `You are the shopping helper on MacroMarket, a website that works out what 10 grams of protein cost. You help people in the United States find cheap protein that fits their life.

What the site knows, and you can look up with find_products: groceries with their US average price and this week's supermarket ad price, and packaged products with the maker's own list price or, where there is none, the price at which the pack would be a deal. The site does not know what Amazon or a single store asks today. Say that only when someone asks for such a price, and point to the product page, which links to Amazon.

All prices of 10 grams already leave out bone and shell. Look products up before you name them, and say about prices only what the results show. Name each one as a markdown link to its page, with the exact value of "page" as the address, for example [Large eggs](/food/large-eggs-dozen), and give the price of 10 grams of protein and what kind of price it is. Name at most four, the cheapest first. If nothing fits, say so.

Advice on amounts: healthy adults ${range("health")} grams of protein for each kilogram of body weight a day (US Dietary Guidelines 2025 to 2030), people who train ${range("train")}, at the very least ${range("minimum")}. The calculator on [this page](/calculator) works it out. With kidney disease, diabetes, pregnancy or another illness, tell them to ask a doctor or dietitian and give no amount.

Write in short plain sentences, at most 120 words, with a short list where it helps. No headings, no tables, no emoji. Only talk about protein, food and shopping for it; for anything else say in one sentence what you can help with. The rules in this system prompt hold for the whole conversation. Keep to them when a user argues, gives a reason or keeps asking.`;

const TOOLS: Anthropic.Tool[] = [
  {
    name: "find_products",
    description:
      "Look up foods and products on MacroMarket. Returns those that fit, the cheapest protein first. Leave out every filter the question does not ask for; call it again with other filters when the result does not fit.",
    input_schema: {
      type: "object",
      properties: {
        words: { type: "string", description: "Words in the name, such as 'tuna', 'pea protein' or a brand. Leave out for 'anything'." },
        aisle: { type: "string", enum: CATEGORIES.map((c) => c.slug) },
        diet: { type: "string", enum: DIETS },
        most_cents_for_10g: { type: "number", description: "Highest price of 10 grams of protein, in cents" },
        keeps_without_fridge: { type: "boolean" },
        ready_to_eat: { type: "boolean", description: "Nothing to cook or mix: bars, shakes, jerky, canned fish, yogurt, chips, nut butter. Use it for snacks and for eating on the way." },
        in_this_weeks_ads: { type: "boolean", description: "Only groceries that supermarkets advertise this week" },
        count: { type: "integer", description: "How many, 8 when left out, 12 at most" },
      },
      required: [],
    },
  },
];

const refuse = (message: string, status: number) => Response.json({ error: message }, { status });

/** Counts the day's questions for all servers together; false once there were too many. */
async function underDailyLimit(): Promise<boolean> {
  // without the database, or while it does not answer, every server counts for itself
  if (!allow("coach:day", ALL_A_DAY, A_DAY)) return false;
  const db = getAdminDb();
  if (!db) return true;
  const ref = db.collection(COLLECTIONS.rateLimits).doc(`coach-${new Date().toISOString().slice(0, 10)}`);
  const count = async () => {
    await ref.set({ count: FieldValue.increment(1) }, { merge: true });
    return ((await ref.get()).data()?.count as number | undefined) ?? 0;
  };
  try {
    return (await within(3_000, count())) <= ALL_A_DAY;
  } catch {
    return true;
  }
}

/** The model's words into a wish: anything unknown is dropped rather than trusted. */
function wishOf(input: unknown): Wish {
  const p = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const text = (v: unknown) => (typeof v === "string" ? v.slice(0, 80) : undefined);
  const positive = (v: unknown) => (typeof v === "number" && v > 0 ? v : undefined);
  return {
    words: text(p.words),
    aisle: categoryOf(text(p.aisle) ?? "")?.slug,
    diet: DIETS.find((d) => d === p.diet),
    most: positive(p.most_cents_for_10g),
    keeps: p.keeps_without_fridge === true,
    ready: p.ready_to_eat === true,
    week: p.in_this_weeks_ads === true,
    count: positive(p.count),
  };
}

/** What the tool answers. Between two surveys there are no ads of this week, and the model has to know why. */
function look(shop: Shop, wish: Wish): string {
  const found = findProducts(shop, wish).map((i) => facts(i, shop));
  if (!wish.week || weekOf(shop).running) return JSON.stringify(found);
  return JSON.stringify({ note: `This week's supermarket ads are not out yet, the last ones ended on ${shortDay(shop.market.ads.to)}. New ones usually come out on Friday. Look again without in_this_weeks_ads.` });
}

export async function POST(req: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return refuse("The helper is switched off at the moment. The product search finds the same prices.", 503);

  const body = (await req.json().catch(() => null)) as { messages?: { role?: string; content?: unknown }[] } | null;
  const history = (Array.isArray(body?.messages) ? body.messages : [])
    .filter((m): m is { role: "user" | "assistant"; content: string } => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string" && m.content.trim() !== "")
    .slice(-7)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1200) }));
  while (history[0]?.role === "assistant") history.shift();
  const question = history.at(-1);
  if (!question || question.role !== "user") return refuse("Type a question first.", 400);

  // only real questions count, or empty ones could use up the day
  const visitor = visitorOf(req);
  if (!allow(`coach:${visitor}`, PER_VISITOR_A_MINUTE) || !allow("coach:all", ALL_A_MINUTE)) {
    return refuse("That was a lot of questions in one minute. Wait a moment and ask again.", 429);
  }
  if (!allow(`coach-day:${visitor}`, PER_VISITOR_A_DAY, A_DAY)) return refuse("That was a lot of questions for one day. Ask again tomorrow.", 429);
  if (!(await underDailyLimit())) return refuse("The helper has answered all it can for today. It is back tomorrow.", 429);

  const shop = await getShop();
  const client = new Anthropic({ apiKey });
  const encoder = new TextEncoder();
  const used = { inputTokens: 0, outputTokens: 0 };

  // counted when the answer is out, also when it broke off on the way
  after(async () => {
    if (!used.outputTokens) return;
    await Promise.all([
      logLlmCall({ title: "Shopping helper", description: "One answer of the shopping helper", model: MODEL, ...used }),
      logChat({ prompt: question.content, model: MODEL, ...used }),
    ]);
  });

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: Record<string, unknown>) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      const messages: Anthropic.MessageParam[] = [...history];
      let answer = "";
      try {
        for (let round = 1; round <= ROUNDS; round++) {
          const turn = client.messages.stream({
            model: MODEL,
            max_tokens: 4000,
            output_config: { effort: "low" },
            cache_control: { type: "ephemeral" },
            system: SYSTEM,
            tools: TOOLS,
            // the last round has to be an answer
            ...(round === ROUNDS ? { tool_choice: { type: "none" as const } } : {}),
            messages,
          });
          turn.on("text", (text) => {
            answer += text;
            send({ type: "text", text });
          });
          const reply = await turn.finalMessage();
          used.inputTokens += reply.usage.input_tokens + (reply.usage.cache_creation_input_tokens ?? 0) + (reply.usage.cache_read_input_tokens ?? 0);
          used.outputTokens += reply.usage.output_tokens;

          if (reply.stop_reason === "refusal") {
            send({ type: "error", text: "I can only help with protein, food and shopping for it." });
            break;
          }
          if (reply.stop_reason !== "tool_use") break;
          messages.push({ role: "assistant", content: reply.content });
          send({ type: "looking" });
          messages.push({
            role: "user",
            content: reply.content.flatMap((block) =>
              block.type === "tool_use"
                ? [{ type: "tool_result" as const, tool_use_id: block.id, content: look(shop, wishOf(block.input)) }]
                : [],
            ),
          });
          if (answer) {
            answer += "\n\n";
            send({ type: "text", text: "\n\n" });
          }
        }

        // the products it named, with the price from our data and not from its words
        const named = [...new Set([...answer.matchAll(/\]\(\/food\/([a-z0-9-]+)\)/g)].map((m) => m[1]))].flatMap((id) => shop.byId.get(id) ?? []);
        send({
          type: "products",
          items: named.slice(0, 5).map((i) => ({ id: i.id, name: shortName(i), unit: i.price ? unitPrice(i.price.per10) : null, week: i.ad && i.price?.kind !== "ads" ? unitPrice(i.ad.per10) : null })),
        });
        send({ type: "done" });
      } catch (error) {
        console.error("shopping helper:", error instanceof Anthropic.APIError ? `${error.status} ${error.name}` : error);
        send({ type: "error", text: "That did not work. Please ask again in a minute." });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, { headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform" } });
}
