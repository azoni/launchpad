import Link from "next/link";
import { SOCIALS } from "@/lib/site";
import { Logo } from "./Logo";
import { FOOT_NAV } from "./nav";

export function Footer() {
  return (
    <footer className="no-print mt-24 border-t border-line bg-wash">
      <div className="wrap grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div className="sm:col-span-2 lg:col-span-1">
          <Link href="/" aria-label="MacroMarket, home" className="inline-flex min-h-11 items-center">
            <Logo />
          </Link>
          <p className="mt-4 max-w-xs text-ink-soft">
            What 10 grams of protein cost, for groceries, powders, bars and shakes. From official US prices and makers' own list prices.
          </p>
          {SOCIALS.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-x-5">
              {SOCIALS.map((s) => (
                <li key={s.name}>
                  <a href={s.url} rel="me noopener" className="foot-link font-semibold">
                    {s.name}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        {FOOT_NAV.map((group) => (
          <nav key={group.title} aria-labelledby={`foot-${group.title}`}>
            <h2 id={`foot-${group.title}`} className="font-semibold tracking-normal">
              {group.title}
            </h2>
            <ul className="mt-2">
              {group.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="foot-link">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="wrap flex flex-col gap-4 py-6 text-[0.95rem] text-ink-soft lg:flex-row lg:items-start lg:justify-between lg:gap-12">
          <p className="max-w-2xl">
            As an Amazon Associate, we earn from qualifying purchases. It costs you nothing, and it never changes a ranking:{" "}
            <Link href="/disclosure" className="link">
              how that works
            </Link>
            . Prices are not medical or dietary advice.
          </p>
          <ul className="flex shrink-0 flex-wrap gap-x-5">
            <li>
              <Link href="/privacy" className="foot-link">
                Privacy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="foot-link">
                Terms
              </Link>
            </li>
            <li>
              <a href="https://azoni.ai" className="foot-link">
                Built by azoni.ai
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
