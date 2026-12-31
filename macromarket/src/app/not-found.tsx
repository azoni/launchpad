import type { Metadata } from "next";
import Link from "next/link";
import { Photo } from "@/components/photo/Photo";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { GUIDE_PHOTO } from "@/lib/photos";

const WAYS = [
  { href: "/this-week", label: "This week's supermarket ads" },
  { href: "/products", label: "All products" },
  { href: "/checker", label: "Price checker" },
  { href: "/blog", label: "Guides" },
];

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="main" className="flex-1">
        <div className="wrap grid grid-cols-[minmax(0,1fr)] items-start gap-x-14 gap-y-8 pt-10 lg:grid-cols-[minmax(0,1fr)_26rem]">
          <div>
            <h1 className="text-title">Page not found</h1>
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
          <Photo photo={GUIDE_PHOTO["protein-prices-ten-years"]} sizes="(min-width: 64rem) 26rem, 92vw" first />
        </div>
      </main>
      <Footer />
    </>
  );
}
