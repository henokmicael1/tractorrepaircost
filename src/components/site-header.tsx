"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, Wrench, X } from "lucide-react";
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
      <div className="mx-auto flex h-16 w-full max-w-[1120px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex min-h-12 min-w-0 items-center gap-2 font-semibold text-ink no-underline">
          <TractorMark />
          <span className="truncate">{site.name}</span>
        </Link>
        {showSearch ? (
          <div className="ml-auto hidden w-[220px] shrink min-[1200px]:block">
            <SearchCombobox items={items} compact />
          </div>
        ) : (
          <div className="ml-auto hidden min-[1200px]:block" />
        )}
        <nav aria-label="Main" className="ml-2 hidden items-center gap-1 min-[1200px]:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="inline-flex min-h-12 items-center px-3 text-[16px] font-semibold text-ink no-underline hover:text-field">
              {link.label}
            </Link>
          ))}
          <Link href="/add" className="inline-flex min-h-12 items-center rounded-xl bg-white px-4 text-[16px] font-semibold text-field no-underline shadow-card ring-1 ring-field/25 transition duration-150 hover:bg-field hover:text-white">
            Add your price
          </Link>
        </nav>
        <button
          type="button"
          className="ml-auto inline-flex min-h-12 items-center gap-2 rounded-xl bg-field-tint px-3 text-field min-[1200px]:hidden"
          aria-label="Menu"
          onClick={() => setOpen(true)}
        >
          <Menu size={24} strokeWidth={2} aria-hidden />
          Menu
        </button>
      </div>
      {open ? (
        <div className="fixed inset-0 z-40 bg-paper px-4 py-4 min-[1200px]:hidden">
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

export function TractorMark() {
  return (
    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-field text-white" aria-hidden="true">
      <Wrench size={20} strokeWidth={2.25} />
    </span>
  );
}
