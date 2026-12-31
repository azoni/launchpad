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
      <summary className="flex min-h-12 list-none items-center gap-2 px-3 font-bold select-none max-[22.4rem]:px-2 [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="relative block h-3.5 w-5">
          <span className="absolute inset-x-0 top-0 h-[3px] bg-white transition-transform group-open:top-1.5 group-open:rotate-45" />
          <span className="absolute inset-x-0 bottom-0 h-[3px] bg-white transition-transform group-open:bottom-1 group-open:-rotate-45" />
        </span>
        Menu
      </summary>
      <nav aria-label="Main" className="absolute inset-x-0 top-full z-40 border-b-8 border-black bg-black px-5 pb-5">
        <NavLinks className="grid gap-1 [&_a]:flex [&_a]:min-h-13 [&_a]:text-xl" onPick={close} />
      </nav>
    </details>
  );
}
