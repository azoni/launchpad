"use client";

/**
 * PostHog, loaded only when a key is set on the server: without one, no visitor downloads it.
 */
const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;

const client = () =>
  KEY && typeof window !== "undefined" ? import("posthog-js").then((m) => m.default) : null;

export function initPostHog() {
  void client()?.then((posthog) =>
    posthog.init(KEY!, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com",
      capture_pageview: true,
      capture_pageleave: true,
      persistence: "localStorage+cookie",
      autocapture: false,
    }),
  );
}

export function trackEvent(event: string, properties?: Record<string, unknown>) {
  void client()?.then((posthog) => posthog.capture(event, properties)).catch(() => {});
}
