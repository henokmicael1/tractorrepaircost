"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { site } from "@/config";
import { SearchCombobox, type SearchItem } from "./search-combobox";

const links = [
  { href: "/repairs", label: "Repairs" },
  { href: "/brands", label: "Brands" },
  { href: "/check", label: "Check a quote" },
];

export function SiteHeader({ items }: { items: SearchItem[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const showSearch = pathname !== "/";
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper">
      <div className="mx-auto flex h-16 w-full max-w-[1120px] items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex min-h-12 items-center gap-2 font-semibold text-ink no-underline">
          <TractorMark />
          <span>{site.name}</span>
        </Link>
        {showSearch ? (
          <div className="ml-auto hidden w-[320px] lg:block">
            <SearchCombobox items={items} compact />
          </div>
        ) : (
          <div className="ml-auto hidden lg:block" />
        )}
        <nav aria-label="Main" className="ml-4 hidden items-center gap-2 md:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="inline-flex min-h-12 items-center px-3 text-[16px] font-semibold text-ink no-underline">
              {link.label}
            </Link>
          ))}
          <Link href="/add" className="inline-flex min-h-12 items-center rounded-[12px] border-2 border-line-strong px-4 text-[16px] font-semibold text-ink no-underline">
            Add your price
          </Link>
        </nav>
        <button
          type="button"
          className="ml-auto inline-flex min-h-12 items-center gap-2 rounded-[12px] border-2 border-line-strong px-3 md:hidden"
          aria-label="Menu"
          onClick={() => setOpen(true)}
        >
          <Menu size={24} strokeWidth={2} aria-hidden />
          Menu
        </button>
      </div>
      {open ? (
        <div className="fixed inset-0 z-40 bg-paper px-4 py-4 md:hidden">
          <div className="flex justify-end">
            <button type="button" className="inline-flex min-h-12 items-center gap-2" aria-label="Close" onClick={() => setOpen(false)}>
              <X size={24} strokeWidth={2} aria-hidden />
              Close
            </button>
          </div>
          <nav className="mt-6 grid gap-2" aria-label="Mobile">
            {[...links, { href: "/add", label: "Add your price" }].map((link) => (
              <Link key={link.href} href={link.href} className="flex min-h-14 items-center text-[18px] font-semibold text-ink no-underline" onClick={() => setOpen(false)}>
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      ) : null}
    </header>
  );
}

function TractorMark() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className="size-9 shrink-0">
      <rect width="64" height="64" rx="8" fill="#1F5C38" />
      <circle cx="18" cy="46" r="10" fill="#FAF7F0" />
      <circle cx="18" cy="46" r="4" fill="#1F5C38" />
      <circle cx="46" cy="44" r="7" fill="#FAF7F0" />
      <circle cx="46" cy="44" r="2.6" fill="#1F5C38" />
      <path d="M8 40h24l6-14h14v14" stroke="#FAF7F0" strokeWidth="4" strokeLinejoin="round" />
      <rect x="30" y="20" width="10" height="8" rx="1.5" fill="#F2C14E" />
    </svg>
  );
}
