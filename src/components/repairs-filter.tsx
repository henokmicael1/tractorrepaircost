"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function RepairsFilter({ initial }: { initial: string }) {
  const router = useRouter();
  const [query, setQuery] = useState(initial);
  return (
    <form className="flex w-full max-w-xs gap-2" onSubmit={(event) => { event.preventDefault(); router.push(query.trim() ? `/repairs?q=${encodeURIComponent(query.trim())}` : "/repairs"); }}>
      <label className="sr-only" htmlFor="repair-filter">Filter repairs</label>
      <input id="repair-filter" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filter repairs" className="h-12 w-full rounded-[4px] border border-n-300 px-3 text-[16px] sm:h-10" />
    </form>
  );
}
