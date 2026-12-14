"use client";

import { useEffect, useState } from "react";
import type { SearchItem } from "@/lib/search";

let loaded: SearchItem[] | null = null;

function loadSearchItems(): Promise<SearchItem[]> {
  if (loaded) return Promise.resolve(loaded);
  return fetch("/search.json")
    .then((response) => (response.ok ? response.json() : []))
    .then((rows: SearchItem[]) => {
      loaded = Array.isArray(rows) ? rows : [];
      return loaded;
    })
    .catch(() => []);
}

export function useSearchItems(active: boolean): SearchItem[] {
  const [items, setItems] = useState<SearchItem[]>(loaded ?? []);
  useEffect(() => {
    if (!active || loaded) return;
    let cancelled = false;
    void loadSearchItems().then((rows) => {
      if (!cancelled) setItems(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [active]);
  return items;
}
