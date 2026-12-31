import Link from "next/link";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { NavLinks } from "./NavLinks";

export function Header() {
  return (
    <header className="no-print sticky top-0 z-40 bg-black text-white">
      <div className="wrap relative flex min-h-16 items-center justify-between gap-6 pr-2 max-[22.4rem]:gap-1 lg:pr-5">
        <Link href="/" aria-label="MacroMarket, home" className="-ml-1 flex min-h-12 items-center px-1">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <NavLinks className="flex items-center gap-1" />
        </nav>
        <MobileMenu />
      </div>
    </header>
  );
}
