"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useSearchItems } from "@/components/search-catalog";
import { rankSearch } from "@/lib/search";

export function HeroSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const items = useSearchItems(open);
  const matches = useMemo(() => (query.trim() ? rankSearch(query, items) : []), [query, items]);
  return (
    <form
      className="relative mt-6 flex max-w-[640px] flex-col gap-2 sm:flex-row"
      onSubmit={(event) => {
        event.preventDefault();
        const hit = matches[0];
        router.push(hit ? hit.href : query.trim() ? `/repairs?q=${encodeURIComponent(query.trim())}` : "/repairs");
      }}
    >
      <label className="sr-only" htmlFor="hero-search">Search a repair or brand</label>
      <input
        id="hero-search"
        value={query}
        onChange={(event) => { setQuery(event.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder="Search a repair or brand"
        className="h-14 w-full rounded-[4px] border border-white/30 bg-white px-4 text-[16px] text-n-900"
      />
      <button className="h-14 shrink-0 bg-brand-700 px-5 text-[15px] font-semibold text-white sm:w-28" type="submit">Search</button>
      {open && query.trim() ? (
        <ul className="absolute top-16 z-10 w-full rounded-[6px] border border-n-200 bg-white text-n-900 shadow-[0_8px_24px_rgba(16,22,28,0.16)] sm:w-[calc(100%-7.5rem)]">
          {matches.length === 0 ? <li className="px-3 py-3 text-[15px]">No match for “{query.trim()}”</li> : matches.map((item) => (
            <li key={item.href}><button type="button" className="flex h-11 w-full items-center justify-between px-3 text-left text-[15px]" onClick={() => router.push(item.href)}><span>{item.label}</span><span className="text-[14px] text-n-600">{item.kind}</span></button></li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}
