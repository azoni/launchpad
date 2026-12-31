import Link from "next/link";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { NavLinks } from "./NavLinks";

export function Header() {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-line bg-paper">
      <div className="wrap relative flex min-h-15 items-center justify-between gap-6 pr-2 max-[22.4rem]:gap-1 lg:pr-5">
        <Link href="/" aria-label="MacroMarket, home" className="flex min-h-12 items-center">
          <Logo />
        </Link>
        <nav aria-label="Main" className="-mr-3 hidden lg:block">
          <NavLinks className="flex items-center" />
        </nav>
        <MobileMenu />
      </div>
    </header>
  );
}
