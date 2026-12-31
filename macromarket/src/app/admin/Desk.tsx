"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Logo } from "@/components/site/Logo";
import type { Count, Overview, Read } from "@/lib/admin/overview";
import { dayName, shortDay } from "@/lib/format";
import { cn } from "@/lib/utils";

const KEY = "mm_admin_key";
const saved = () => {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};

/** The admin page: is everything running, what do people do, and what can be posted this week. */
export function Desk() {
  const [key, setKey] = useState("");
  const [data, setData] = useState<Overview | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (given: string) => {
    setBusy(true);
    setMessage("");
    try {
      const answer = await fetch("/api/admin/overview", { headers: { Authorization: `Bearer ${given}` } });
      if (!answer.ok) {
        const { error } = (await answer.json().catch(() => ({}))) as { error?: string };
        if (answer.status === 401) localStorage.removeItem(KEY);
        setData(null);
        setMessage(error ?? `The server answered with ${answer.status}.`);
        return;
      }
      setData((await answer.json()) as Overview);
      setKey(given);
      localStorage.setItem(KEY, given);
    } catch {
      setMessage("The server did not answer. Try again in a minute.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    const given = saved();
    if (given) void Promise.resolve().then(() => load(given));
  }, [load]);

  return (
    <>
      <header className="bg-black text-white">
        <div className="wrap flex min-h-16 items-center justify-between gap-4">
          <Link href="/" aria-label="MacroMarket, home">
            <Logo />
          </Link>
          {data && (
            <button
              type="button"
              className="min-h-11 px-2 font-bold hover:text-price"
              onClick={() => {
                localStorage.removeItem(KEY);
                setData(null);
                setKey("");
              }}
            >
              Sign out
            </button>
          )}
        </div>
      </header>
      <main className="wrap py-10">
        {data ? (
          <Panels data={data} adminKey={key} reload={() => load(key)} busy={busy} />
        ) : (
          <form
            className="max-w-sm"
            onSubmit={(e) => {
              e.preventDefault();
              const given = String(new FormData(e.currentTarget).get("key") ?? "").trim();
              if (given) void load(given);
            }}
          >
            <h1 className="text-head">Admin</h1>
            <label htmlFor="key" className="mt-6 block font-bold">
              Admin key
            </label>
            <input id="key" name="key" type="password" autoComplete="current-password" className="field mt-1" />
            <button type="submit" disabled={busy} className="btn btn-solid mt-4">
              {busy ? "Signing in" : "Sign in"}
            </button>
            <p role="status" className="mt-4 text-high">
              {message}
            </p>
          </form>
        )}
      </main>
    </>
  );
}

function Panels({ data, adminKey, reload, busy }: { data: Overview; adminKey: string; reload: () => Promise<void>; busy: boolean }) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-title">Admin</h1>
        <button type="button" className="btn btn-plain" disabled={busy} onClick={() => void reload()}>
          {busy ? "Loading" : "Load again"}
        </button>
      </div>
      <div className="stack mt-10">
        <Prices data={data} adminKey={adminKey} reload={reload} />
        <Post data={data} />
        <Pins data={data} />
        <People data={data} />
        <Questions data={data} />
        <Settings data={data} />
        <OldPosts data={data} />
      </div>
    </>
  );
}

function Panel({ title, children, note }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-head">{title}</h2>
      {note && <p className="prose-width mt-2 text-ink-soft">{note}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

/** What a failed read looks like: never a zero. */
function Known<T>({ from, children }: { from: Read<T>; children: (value: T) => ReactNode }) {
  if (from.ok) return children(from.value);
  return <p className="rounded-tag bg-high-soft px-3 py-2 text-high">Could not be read: {from.why}.</p>;
}

const when = (iso: string) => (iso ? new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "");

function Prices({ data, adminKey, reload }: { data: Overview; adminKey: string; reload: () => Promise<void> }) {
  const [running, setRunning] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const look = async (task: string) => {
    setRunning(task);
    try {
      const answer = await fetch(`/api/admin/market?task=${task}`, { method: "POST", headers: { Authorization: `Bearer ${adminKey}` } });
      const { note, problems = [], saved: kept, error } = (await answer.json()) as { note?: string; problems?: string[]; saved?: boolean; error?: string };
      setAnswers((a) => ({ ...a, [task]: [error ?? note, kept === false && "Nothing was saved, there is no database", ...problems].filter(Boolean).join(". ") }));
      await reload();
    } catch {
      setAnswers((a) => ({ ...a, [task]: "The server did not answer in time. Look again in a minute, the prices may have come in all the same." }));
    } finally {
      setRunning(null);
    }
  };
  return (
    <Panel title="Prices" note="The site looks for new prices by itself, twice a day. The buttons do the same right now.">
      {data.unread && (
        <p className="mb-4 rounded-tag bg-high-soft px-3 py-2 text-high">The saved prices could not be read: {data.unread}. Below are the ones the site was built with.</p>
      )}
      <ul className="border-t-2 border-black">
        {data.sources.map((s) => {
          const run = data.runs.ok ? data.runs.value[s.task] : undefined;
          return (
            <li key={s.task} className="grid gap-x-6 gap-y-2 border-b border-black py-4 sm:grid-cols-[1fr_auto] sm:items-center">
              <div>
                <p>
                  <strong>{s.name}</strong>: {s.shows}
                </p>
                <p className="text-[0.9375rem] text-ink-soft">
                  {run ? `Last look ${when(run.at)}: ${run.note}. ` : data.runs.ok ? "No look yet. " : `The last look could not be read: ${data.runs.why}. `}
                  {s.rhythm}
                </p>
                {run && run.problems.length > 0 && (
                  <details className="mt-1 text-[0.9375rem]">
                    <summary className="py-1 font-bold">
                      {run.problems.length} {run.problems.length === 1 ? "thing" : "things"} to know
                    </summary>
                    <ul className="list-disc pl-5">
                      {run.problems.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  </details>
                )}
                {answers[s.task] && (
                  <p role="status" className="mt-1 font-bold">
                    {answers[s.task]}
                  </p>
                )}
              </div>
              <button type="button" className="btn btn-plain justify-self-start" disabled={running !== null} onClick={() => void look(s.task)}>
                {running === s.task ? "Looking" : "Look now"}
              </button>
            </li>
          );
        })}
      </ul>
      <h3 className="mt-10 text-sub">Costco and Sam&apos;s Club</h3>
      <p className="prose-width mt-2">
        Kept by hand, last checked on {dayName(data.clubs.checked)}. A sale disappears from the site on the day after it ends. The clubs change their books about once a month, so ask Claude to check them then.
      </p>
      {data.clubs.sales.length > 0 ? (
        <ul className="mt-3 list-disc pl-5">
          {data.clubs.sales.map((s) => (
            <li key={s.name}>
              {s.name}: {s.price}, until {shortDay(s.until)}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 font-bold">No sale is running that the site knows of.</p>
      )}
    </Panel>
  );
}

function Copy({ text, children }: { text: string; children: ReactNode }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-solid"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 2500);
      }}
    >
      {done ? "Copied" : children}
    </button>
  );
}

function Post({ data }: { data: Overview }) {
  const { week } = data;
  if (!week) {
    return (
      <Panel title="This week's post">
        <p>The last supermarket ads have ended and the next are not out yet. A new post appears here together with them.</p>
      </Panel>
    );
  }
  return (
    <Panel title="This week's post" note={<>Made from this week&apos;s prices, true until {dayName(week.until)}. Nothing is posted by itself.</>}>
      <div className="grid gap-8 md:grid-cols-[18rem_1fr]">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element -- drawn by the site itself, already in the size it is posted in */}
          <img src={week.picture} alt="The five cheapest proteins in this week's ads" width={1080} height={1350} className="w-full border border-steel-deep" />
          <a href={week.picture} download={`macromarket-${week.until}.png`} className="btn btn-plain mt-3 w-full">
            Save the picture
          </a>
        </div>
        <div>
          <h3 className="text-sub">Instagram</h3>
          <p className="mt-2 whitespace-pre-line rounded-panel bg-steel p-4">{week.caption}</p>
          <div className="mt-3">
            <Copy text={week.caption}>Copy the text</Copy>
          </div>
          <h3 className="mt-8 text-sub">X</h3>
          <p className="mt-2 rounded-panel bg-steel p-4 break-words">{week.short}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <a href={`https://x.com/intent/post?text=${encodeURIComponent(week.short)}`} target="_blank" rel="noreferrer" className="btn btn-solid">
              Open in X
            </a>
          </div>
        </div>
      </div>
    </Panel>
  );
}

function Pins({ data }: { data: Overview }) {
  const { pins } = data;
  return (
    <Panel
      title="Pinterest"
      note={`Once the site is claimed on Pinterest and each board has its feed, new pins go up by themselves. ${pins.out} ${pins.out === 1 ? "pin is" : "pins are"} out, ${pins.planned} are planned, and one about the new average prices comes every month.`}
    >
      <ul className="mb-6 border-t border-black">
        {pins.boards.map((b) => (
          <li key={b.feed} className="border-b border-steel-deep py-2">
            <strong>{b.name}</strong> <span className="break-all text-ink-soft">{b.feed}</span>
            <p className="text-[0.9375rem] leading-snug text-ink-soft">{b.about}</p>
          </li>
        ))}
      </ul>
      {pins.next.length > 0 ? (
        <ul className="grid grid-cols-2 gap-5 md:grid-cols-4">
          {pins.next.map((p) => (
            <li key={p.id}>
              {/* eslint-disable-next-line @next/next/no-img-element -- drawn by the site itself */}
              <img src={p.picture.url} alt={p.title} width={p.picture.width} height={p.picture.height} loading="lazy" className="w-full border border-steel-deep" />
              <p className="mt-2 text-[0.9375rem] leading-snug">
                <strong>{shortDay(p.day)}</strong> {p.title}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p>Every planned pin is out. New ones go at the end of src/data/pins.json.</p>
      )}
    </Panel>
  );
}

function Counts({ list, title, none }: { list: Count[]; title: string; none: string }) {
  return (
    <div>
      <h3 className="text-sub">{title}</h3>
      {list.length ? (
        <ol className="mt-2 border-t border-black">
          {list.map((c) => (
            <li key={c.path ?? c.name} className="flex justify-between gap-4 border-b border-steel-deep py-2">
              {c.path ? (
                <Link href={c.path} className="link">
                  {c.name}
                </Link>
              ) : (
                <span>{c.name}</span>
              )}
              <strong>{c.count}</strong>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-2">{none}</p>
      )}
    </div>
  );
}

function People({ data }: { data: Overview }) {
  return (
    <Panel title="What people do">
      <Known from={data.clicks}>
        {(c) => (
          <>
            <p className="prose-width">
              {c.month} {c.month === 1 ? "click" : "clicks"} on Amazon links in the last 30 days, {c.week} of them in the last seven.
            </p>
            <div className="mt-6 grid gap-10 md:grid-cols-2">
              <Counts list={c.products} title="Clicked products" none="None yet." />
              <Counts list={c.places} title="Clicked from" none="None yet." />
            </div>
          </>
        )}
      </Known>
      <div className="mt-10">
        <Known from={data.views}>{(v) => <Counts list={v} title="Most viewed products, since the start" none="None yet." />}</Known>
      </div>
      <div className="mt-6">
        <Known from={data.subscribers}>
          {(n) => (
            <p>
              {n} {n === 1 ? "e-mail address" : "e-mail addresses"} left in the old newsletter form. No mail was ever sent, and the form is gone.
            </p>
          )}
        </Known>
      </div>
    </Panel>
  );
}

function Questions({ data }: { data: Overview }) {
  return (
    <Panel title="Questions to the shopping helper">
      <Known from={data.questions}>
        {({ list, cents }) =>
          list.length ? (
            <>
              <p>The last hundred answers cost {cents < 1 ? "less than one cent" : `${cents.toFixed(1)} cents`} together.</p>
              <ul className="mt-3 border-t border-black">
                {list.map((q, i) => (
                  <li key={i} className="border-b border-steel-deep py-2">
                    <span className="mr-3 text-ink-soft">{when(q.at)}</span>
                    {q.text}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>None yet.</p>
          )
        }
      </Known>
    </Panel>
  );
}

function Settings({ data }: { data: Overview }) {
  return (
    <Panel title="Settings" note="Set on the server, so changing one needs a new deploy.">
      <ul className="grid gap-x-10 border-t border-black md:grid-cols-2">
        {data.settings.map((s) => (
          <li key={s.name} className="flex gap-4 border-b border-steel-deep py-2">
            <strong className={cn("w-8 shrink-0", s.on ? "text-good" : "text-ink-soft")}>{s.on ? "On" : "Off"}</strong>
            <span>
              {s.name}, <span className="text-ink-soft">{s.about}</span>
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function OldPosts({ data }: { data: Overview }) {
  return (
    <Panel title="The old blog" note="The posts an earlier version of the site wrote by itself. They stay in the database, and their addresses lead to the new guides.">
      <Known from={data.posts}>
        {(posts) =>
          posts.length ? (
            <ul className="border-t border-black">
              {posts.map((p) => (
                <li key={p.title + p.day} className="border-b border-black">
                  <details>
                    <summary className="py-3">
                      <strong>{p.title}</strong>
                      <span className="text-ink-soft">
                        , {p.status}
                        {p.day && `, ${dayName(p.day)}`}
                      </span>
                    </summary>
                    <div className="pb-6">
                      {p.now && (
                        <p className="mb-3">
                          Leads to{" "}
                          <Link href={p.now} className="link">
                            {p.now}
                          </Link>
                        </p>
                      )}
                      <p className="prose-width whitespace-pre-wrap break-words">{p.body}</p>
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          ) : (
            <p>There are none.</p>
          )
        }
      </Known>
    </Panel>
  );
}
