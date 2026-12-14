"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Menu, Search, X } from "lucide-react";
import { rankSearch, type SearchItem } from "@/lib/search";
import { Sheet } from "@/components/ui/overlay";
import { Button } from "@/components/ui/button";

const links = [
  { href: "/repairs", label: "Repairs" },
  { href: "/brands", label: "Brands" },
  { href: "/check", label: "Check a quote" },
  { href: "/labor-rates", label: "Labor rates" },
];

export function SiteHeader({ items }: { items: SearchItem[] }) {
  const pathname = usePathname();
  const ink = pathname === "/";
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  return (
    <header className={ink ? "sticky top-0 z-30 bg-ink text-white" : "sticky top-0 z-30 border-b border-n-200 bg-white text-n-900"}>
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center gap-3 px-4 sm:px-6">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 font-display text-[18px] font-extrabold tracking-[0.04em] uppercase no-underline">
          <span className="size-1 bg-brand-600" aria-hidden />
          Tractor Repair Cost
        </Link>
        <nav aria-label="Main" className="ml-6 hidden items-center gap-1 min-[1200px]:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="inline-flex h-10 items-center px-3 text-[15px] font-semibold no-underline hover:underline">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <button type="button" className="inline-flex size-11 items-center justify-center" aria-label="Search" onClick={() => setSearch(true)}>
            <Search className="size-5" aria-hidden />
          </button>
          <Link href="/add" className={`hidden h-10 items-center rounded-[4px] border px-4 text-[15px] font-semibold no-underline min-[1200px]:inline-flex ${ink ? "border-white/40 text-white" : "border-n-300 text-n-900"}`}>
            Add your price
          </Link>
          <button type="button" className="inline-flex size-11 items-center justify-center min-[1200px]:hidden" aria-label="Menu" onClick={() => setMenu(true)}>
            <Menu className="size-5" aria-hidden />
          </button>
        </div>
      </div>
      <Sheet open={menu} onOpenChange={setMenu} title="Tractor Repair Cost">
        <div className="flex h-[calc(100%-64px)] flex-col">
        <nav aria-label="Mobile" className="flex flex-col">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="flex h-14 items-center border-b border-n-200 px-4 text-[16px] font-semibold text-n-900 no-underline" onClick={() => setMenu(false)}>
              {link.label}
            </Link>
          ))}
          <Link href="/add" className="flex h-14 items-center px-4 text-[16px] font-semibold text-n-900 no-underline" onClick={() => setMenu(false)}>Add your price</Link>
        </nav>
        <div className="mt-auto p-4">
          <Button asChild className="w-full"><Link href="/check" onClick={() => setMenu(false)}>Check a quote</Link></Button>
        </div>
        </div>
      </Sheet>
      <SearchDialog open={search} onOpenChange={setSearch} items={items} />
    </header>
  );
}

function SearchDialog({ open, onOpenChange, items }: { open: boolean; onOpenChange: (open: boolean) => void; items: SearchItem[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const matches = useMemo(() => (query.trim() ? rankSearch(query, items) : items.slice(0, 6)), [query, items]);
  function go(href: string) {
    onOpenChange(false);
    setQuery("");
    router.push(href);
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Search" side="right">
      <form
        className="grid gap-3 p-4"
        onSubmit={(event) => {
          event.preventDefault();
          go(query.trim() ? `/repairs?q=${encodeURIComponent(query.trim())}` : "/repairs");
        }}
      >
        <label className="sr-only" htmlFor="command-search">Search a repair or brand</label>
        <input
          id="command-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search a repair or brand"
          className="h-14 rounded-[4px] border border-n-300 px-3 text-[16px]"
        />
        <ul className="max-h-[50vh] overflow-auto">
          {matches.map((item) => (
            <li key={item.href}>
              <button type="button" className="flex h-11 w-full items-center justify-between text-left text-[15px]" onClick={() => go(item.href)}>
                <span>{item.label}</span>
                <span className="text-[14px] text-n-600">{item.kind === "brand" ? "Brand" : item.kind === "model" ? "Model" : "Repair"}</span>
              </button>
            </li>
          ))}
          {query.trim() && matches.length === 0 ? <li className="py-3 text-[15px] text-n-600">No match for “{query.trim()}”</li> : null}
        </ul>
        <Button type="submit">Search</Button>
        <button type="button" className="inline-flex h-11 items-center justify-center gap-2 text-[15px]" onClick={() => onOpenChange(false)}>
          <X className="size-4" aria-hidden /> Close
        </button>
      </form>
    </Sheet>
  );
}
