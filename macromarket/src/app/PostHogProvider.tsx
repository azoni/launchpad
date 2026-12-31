"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { initPostHog } from "@/lib/analytics/posthog";

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  const page = usePathname();

  // Once per visit. The site's own server passes the count on, so no key has to be in the browser.
  useEffect(() => {
    initPostHog();
    try {
      if (sessionStorage.getItem("mm_visit")) return;
      sessionStorage.setItem("mm_visit", "1");
    } catch {
      return;
    }
    fetch("/api/visit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ page }), keepalive: true }).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return <>{children}</>;
}
