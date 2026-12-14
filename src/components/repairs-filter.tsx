"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function RepairsFilter({ initial }: { initial: string }) {
  const router = useRouter();
  const [query, setQuery] = useState(initial);
  return (
    <form role="search" className="mt-5 flex w-full max-w-[560px] gap-2" onSubmit={(event) => { event.preventDefault(); router.push(query.trim() ? "/repairs?q=" + encodeURIComponent(query.trim()) : "/repairs"); }}>
      <label className="sr-only" htmlFor="repair-filter">Search repairs, brands or models</label>
      <input id="repair-filter" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a repair, brand or model" className="h-12 min-w-0 flex-1 rounded-[4px] border border-n-300 bg-white px-3 text-[16px] text-n-900" />
      <button type="submit" className="h-12 shrink-0 rounded-[4px] bg-brand-700 px-4 text-[15px] font-semibold text-white hover:bg-brand-800">Search</button>
    </form>
  );
}
