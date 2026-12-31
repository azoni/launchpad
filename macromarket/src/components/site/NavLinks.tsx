"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { MAIN_NAV } from "./nav";

/** The main links. The page one is on stands in green. */
export function NavLinks({ className, onPick }: { className?: string; onPick?: () => void }) {
  const path = usePathname();
  return (
    <ul className={className}>
      {MAIN_NAV.map(({ href, label }) => {
        const here = path === href || path.startsWith(`${href}/`);
        return (
          <li key={href}>
            <Link href={href} onClick={onPick} aria-current={here ? "page" : undefined} className={cn("nav-link", here && "nav-here")}>
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
