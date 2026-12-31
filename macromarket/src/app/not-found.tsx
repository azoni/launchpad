import type { Metadata } from "next";
import Link from "next/link";
import { Pack } from "@/components/pack/Pack";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";

const WAYS = [
  { href: "/this-week", label: "This week's supermarket ads" },
  { href: "/products", label: "All products" },
  { href: "/checker", label: "Price checker" },
  { href: "/blog", label: "Guides" },
];

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

/** An empty place on the shelf. */
export default function NotFound() {
  return (
    <>
      <Header />
      <main id="main" className="flex-1">
        <div className="wrap pt-12">
          <h1 className="text-title">This page is not on the shelf</h1>
          <p className="prose-width mt-4 text-[1.15rem]">The address is wrong, or the page has moved. These are the ways back:</p>
          <ul className="mt-5 flex flex-wrap gap-3">
            {WAYS.map((w) => (
              <li key={w.href}>
                <Link href={w.href} className="btn btn-plain">
                  {w.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-16" aria-hidden="true">
          <div className="wrap grid grid-cols-3 items-end gap-6">
            <Pack kind="eggs" color="sky" label="Eggs" className="mx-auto w-full max-w-40" />
            <span />
            <Pack kind="tub" color="blue" label="Whey" className="mx-auto w-full max-w-32" />
          </div>
          <div className="bg-black py-3">
            <div className="wrap grid grid-cols-3 gap-6">
              <span />
              <span className="mx-auto grid w-full max-w-44 grid-cols-2 overflow-hidden rounded-tag bg-white">
                <span className="figure bg-price p-2 text-[2.2rem]">404</span>
                <span className="self-center p-2 text-[0.8rem] leading-tight font-semibold">nothing here</span>
              </span>
              <span />
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
