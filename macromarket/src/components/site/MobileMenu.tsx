"use client";

import { useRef } from "react";
import { NavLinks } from "./NavLinks";

/** Works without JavaScript; with it, choosing a link or the Escape key closes the menu. */
export function MobileMenu() {
  const menu = useRef<HTMLDetailsElement>(null);
  const close = () => menu.current?.removeAttribute("open");
  return (
    <details
      ref={menu}
      className="group lg:hidden"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !menu.current?.open) return;
        close();
        menu.current.querySelector("summary")?.focus();
      }}
    >
      <summary className="flex min-h-12 list-none items-center gap-2 px-3 font-semibold select-none max-[22.4rem]:px-2 [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="relative block h-3.5 w-5">
          <span className="absolute inset-x-0 top-0 h-0.5 bg-ink transition-transform group-open:top-1.5 group-open:rotate-45" />
          <span className="absolute inset-x-0 bottom-0 h-0.5 bg-ink transition-transform group-open:bottom-1 group-open:-rotate-45" />
        </span>
        Menu
      </summary>
      <nav aria-label="Main" className="absolute inset-x-0 top-full z-40 border-b border-line bg-paper px-5 pb-4 shadow-[0_12px_20px_-12px_rgb(0_0_0/0.25)]">
        <NavLinks className="grid [&_a]:flex [&_a]:min-h-13 [&_a]:border-t [&_a]:border-line [&_a]:px-0 [&_a]:text-lg" onPick={close} />
      </nav>
    </details>
  );
}
