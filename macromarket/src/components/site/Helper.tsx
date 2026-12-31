"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics/posthog";

interface Named {
  id: string;
  name: string;
  unit: string | null;
  week: string | null;
}

interface Message {
  role: "user" | "assistant";
  content: string;
  products?: Named[];
  /** not an answer: something went wrong */
  failed?: boolean;
}

const IDEAS = [
  "What is the cheapest way to 100 grams of protein today?",
  "Snacks with a lot of protein that need no fridge",
  "Cheap vegan protein without soy",
  "Which whey powder is worth its price?",
  "What should I buy from this week's ads?",
];

/** The few things the helper writes: links to our own pages (`//` would lead to another site), bold words, short lists. */
function Written({ text }: { text: string }) {
  const inline = (line: string) =>
    line.split(/(\[[^\]]+\]\(\/(?![/\\])[^)\s]*\)|\*\*[^*]+\*\*)/g).map((part, i) => {
      const link = part.match(/^\[([^\]]+)\]\((\/(?![/\\])[^)\s]*)\)$/);
      if (link)
        return (
          <Link key={i} href={link[2]} className="link font-bold">
            {link[1]}
          </Link>
        );
      return part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <b key={i}>{part.slice(2, -2)}</b> : part;
    });
  const blocks: { list: boolean; lines: string[] }[] = [];
  for (const line of text.split("\n")) {
    const item = line.match(/^\s*(?:[-*]|\d+\.)\s+(.*)/);
    const last = blocks.at(-1);
    if (item) {
      if (last?.list) last.lines.push(item[1]);
      else blocks.push({ list: true, lines: [item[1]] });
    } else if (line.trim()) blocks.push({ list: false, lines: [line.trim()] });
  }
  return (
    <>
      {blocks.map((b, i) =>
        b.list ? (
          <ul key={i} className="grid list-disc gap-1.5 pl-5">
            {b.lines.map((l, j) => (
              <li key={j}>{inline(l)}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{inline(b.lines[0])}</p>
        ),
      )}
    </>
  );
}

export function Helper() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [looking, setLooking] = useState(false);
  const latest = useRef<HTMLParagraphElement>(null);
  const started = useRef(false);

  async function ask(question: string) {
    const content = question.trim();
    if (!content || busy) return;
    setText("");
    setBusy(true);
    trackEvent("helper_question");
    const sent: Message[] = [...messages.filter((m) => !m.failed && m.content), { role: "user", content }];
    setMessages([...sent, { role: "assistant", content: "" }]);
    const change = (fn: (m: Message) => Message) => setMessages((all) => [...all.slice(0, -1), fn(all.at(-1)!)]);
    const fail = (why: string) => change((m) => (m.content ? m : { ...m, content: why, failed: true }));

    try {
      const res = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: sent.map((m) => ({ role: m.role, content: m.content })) }),
      });
      if (!res.ok || !res.body) {
        const why = (await res.json().catch(() => null)) as { error?: string } | null;
        fail(why?.error ?? "That did not work. Please ask again in a minute.");
        return;
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let rest = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const lines = (rest + value).split("\n");
        rest = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const event = JSON.parse(line.slice(6)) as { type: string; text?: string; items?: Named[] };
          if (event.type === "text") {
            setLooking(false);
            change((m) => ({ ...m, content: m.content + event.text }));
          } else if (event.type === "looking") setLooking(true);
          else if (event.type === "products") change((m) => ({ ...m, products: event.items }));
          else if (event.type === "error") fail(event.text ?? "That did not work.");
        }
      }
      fail("There was no answer. Please ask again.");
    } catch {
      fail("The connection broke. Please ask again.");
    } finally {
      setBusy(false);
      setLooking(false);
    }
  }

  // a link can bring its question along: /coach?q=...
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const q = new URLSearchParams(window.location.search).get("q");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    if (q) void ask(q.slice(0, 300));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // a new question goes to the top of the screen, and its answer grows below it
  useEffect(() => {
    if (messages.length) latest.current?.scrollIntoView({ block: "start" });
  }, [messages.length]);

  return (
    <div className="max-w-3xl">
      <div aria-live="polite" aria-busy={busy}>
        {messages.map((m, i) =>
          m.role === "user" ? (
            <p key={i} ref={i === messages.length - 2 ? latest : undefined} className="mt-8 scroll-mt-20 border-l-8 border-price pl-4 text-[1.15rem] font-bold first:mt-0">
              {m.content}
            </p>
          ) : (
            <div key={i} className="mt-3 grid gap-3 border-l-8 border-black pl-4">
              {m.content ? <Written text={m.content} /> : <p className="text-ink-soft">{looking ? "Looking through the shelves" : "One moment"}</p>}
              {m.products && m.products.length > 0 && (
                <ul className="mt-1 flex flex-wrap gap-2" aria-label="Products in this answer">
                  {m.products.map((p) => (
                    <li key={p.id}>
                      <Link href={`/food/${p.id}`} className="flex min-h-11 items-stretch overflow-hidden rounded-tag border-2 border-black bg-white hover:bg-price-soft">
                        {(p.week ?? p.unit) && <span className="figure grid place-items-center bg-price px-2.5 pt-1 text-[1.35rem]">{p.week ?? p.unit}</span>}
                        <span className="self-center px-3 py-1.5 text-[0.95rem] leading-tight font-bold">
                          {p.name}
                          {p.week && <span className="block text-[0.8rem] font-normal">in this week's ads</span>}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ),
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void ask(text);
        }}
        className={messages.length ? "mt-8" : undefined}
      >
        <label htmlFor="question" className="font-bold">
          {messages.length ? "Ask something else" : "What are you looking for?"}
        </label>
        <div className="mt-1.5 grid gap-3 sm:grid-cols-[1fr_auto]">
          <input id="question" value={text} onChange={(e) => setText(e.target.value)} maxLength={600} autoComplete="off" enterKeyHint="send" className="field" />
          <button type="submit" disabled={busy || !text.trim()} className="btn btn-solid disabled:opacity-45">
            {busy ? "One moment" : "Ask"}
          </button>
        </div>
      </form>

      {messages.length === 0 && (
        <ul className="mt-5 flex flex-wrap gap-2.5" aria-label="Examples">
          {IDEAS.map((idea) => (
            <li key={idea}>
              <button type="button" onClick={() => void ask(idea)} className="btn btn-plain text-left text-[0.97rem] font-semibold">
                {idea}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
