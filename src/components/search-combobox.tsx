"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";

export type SearchItem = { kind: "repair" | "brand"; label: string; href: string; aliases: string[] };

export function SearchCombobox({ items, compact = false }: { items: SearchItem[]; compact?: boolean }) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [debounced, setDebounced] = useState("");
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query.trim().toLowerCase()), 100);
    return () => window.clearTimeout(timer);
  }, [query]);

  const matches = useMemo(() => {
    if (!debounced) return items.slice(0, 6);
    return items
      .filter((item) => `${item.label} ${item.aliases.join(" ")}`.toLowerCase().includes(debounced))
      .slice(0, 6);
  }, [debounced, items]);

  function go(href?: string) {
    if (href) {
      router.push(href);
      return;
    }
    router.push(query.trim() ? `/repairs?q=${encodeURIComponent(query.trim())}` : "/repairs");
  }

  return (
    <div ref={box} className="relative">
      <label htmlFor={compact ? undefined : "site-search"} className={compact ? "sr-only" : "mb-2 block text-[16px] font-semibold leading-5"}>
        Search a repair
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-4" size={24} strokeWidth={2} aria-hidden />
        <input
          id={compact ? "header-search" : "site-search"}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          value={query}
          placeholder='Try "Kubota clutch" or "hydraulic leak"'
          className="h-14 w-full rounded-xl border border-line-strong bg-card pl-12 pr-4 text-[18px] leading-7 shadow-card"
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActive((value) => Math.min(value + 1, Math.max(matches.length - 1, 0)));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((value) => Math.max(value - 1, 0));
            } else if (event.key === "Enter") {
              event.preventDefault();
              go(matches[active]?.href);
            } else if (event.key === "Escape") {
              setOpen(false);
            }
          }}
        />
      </div>
      {open && matches.length > 0 ? (
        <ul id={listId} role="listbox" className="panel absolute z-20 mt-2 w-full overflow-hidden py-1">
          {matches.map((item, index) => (
            <li key={item.href} role="option" aria-selected={index === active}>
              <button
                type="button"
                className={`flex min-h-14 w-full items-center px-4 text-left text-[18px] ${index === active ? "bg-soil" : "bg-card"}`}
                onMouseDown={(event) => {
                  event.preventDefault();
                  go(item.href);
                }}
              >
                <span className="mr-3 text-[16px] text-muted">{item.kind === "brand" ? "Brand" : "Repair"}</span>
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
