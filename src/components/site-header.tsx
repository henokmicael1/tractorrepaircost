"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Command } from "cmdk";
import { Menu, Search } from "lucide-react";
import { useSearchItems } from "@/components/search-catalog";
import { rankSearch } from "@/lib/search";
import { Mark } from "@/components/mark";
import { Sheet } from "@/components/ui/overlay";
import { Button } from "@/components/ui/button";
import * as Dialog from "@radix-ui/react-dialog";

const links = [
  { href: "/repairs", label: "Repairs" },
  { href: "/brands", label: "Brands" },
  { href: "/guides", label: "Guides" },
  { href: "/check", label: "Check a quote" },
  { href: "/labor-rates", label: "Labor rates" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const ink = pathname === "/";
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  return (
    <header className={ink ? "sticky top-0 z-30 bg-ink text-white" : "sticky top-0 z-30 border-b border-n-200 bg-white text-n-900"}>
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center gap-3 px-4 sm:px-6">
        <Link href="/" className="inline-flex min-h-11 min-w-0 items-center gap-2 font-display text-[15px] font-extrabold tracking-[0.01em] whitespace-nowrap uppercase no-underline min-[400px]:text-[18px] min-[400px]:tracking-[0.04em]">
          <Mark size={32} />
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
      <SearchDialog open={search} onOpenChange={setSearch} />
    </header>
  );
}

function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const items = useSearchItems(open);
  const matches = useMemo(() => (query.trim() ? rankSearch(query, items) : items.slice(0, 8)), [query, items]);
  function go(href: string) {
    onOpenChange(false);
    setQuery("");
    router.push(href);
  }
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[rgba(16,22,28,0.5)]" />
        <Dialog.Content className="fixed top-[12vh] left-1/2 z-50 w-[min(560px,calc(100%-32px))] -translate-x-1/2 rounded-[6px] border border-n-200 bg-white text-n-900 shadow-[0_8px_24px_rgba(16,22,28,0.16)] outline-none">
          <Dialog.Title className="sr-only">Search</Dialog.Title>
          <Command shouldFilter={false} label="Search">
            <Command.Input autoFocus value={query} onValueChange={setQuery} placeholder="Search a repair or brand" className="h-14 w-full border-b border-n-200 px-4 text-[16px] outline-none" />
            <Command.List className="max-h-80 overflow-auto p-2">
              <Command.Empty className="px-3 py-3 text-[15px] text-n-600">No match for “{query.trim()}”</Command.Empty>
              {matches.map((item) => (
                <Command.Item key={item.href} value={item.href} onSelect={() => go(item.href)} className="flex h-12 cursor-pointer items-center justify-between rounded-[4px] px-3 text-[15px] data-[selected=true]:bg-n-50">
                  <span>{item.label}</span>
                  <span className="text-[14px] text-n-600">{item.kind === "brand" ? "Brand" : item.kind === "model" ? "Model" : "Repair"}</span>
                </Command.Item>
              ))}
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
