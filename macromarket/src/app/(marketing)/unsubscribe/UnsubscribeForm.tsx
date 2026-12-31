"use client";

import { useState } from "react";

export function UnsubscribeForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === "busy") return;
    setState("busy");
    try {
      const res = await fetch("/api/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setState(res.ok ? "done" : "error");
    } catch {
      setState("error");
    }
  }

  return (
    <form onSubmit={submit} className="grid max-w-xl gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
      <div>
        <label htmlFor="address" className="font-bold">
          E-mail address
        </label>
        <input id="address" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field mt-1.5" />
      </div>
      <button type="submit" disabled={state === "busy"} className="btn btn-solid min-h-13 disabled:opacity-50">
        {state === "busy" ? "One moment" : "Stop the e-mails"}
      </button>
      <p role="status" className="min-h-7 sm:col-span-2">
        {state === "done" && <b>Done. You will get no more e-mails from us.</b>}
        {state === "error" && "That did not work. Check the address and try again."}
      </p>
    </form>
  );
}
