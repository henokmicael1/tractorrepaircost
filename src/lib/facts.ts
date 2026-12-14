import { pricesWord } from "./format";
import type { PriceRecord } from "./normalize";
import { monthYear } from "./present";
import { headlinePrices } from "./stats";

export function brandsInUse(rows: PriceRecord[]) {
  const map = new Map<string, { slug: string; name: string; count: number }>();
  for (const row of rows) {
    if (row.brandSlug === "unknown") continue;
    const current = map.get(row.brandSlug) ?? { slug: row.brandSlug, name: row.brand, count: 0 };
    current.count += 1;
    map.set(row.brandSlug, current);
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** Every public count comes from this function so pages cannot drift apart. */
export function siteFacts(rows: PriceRecord[]) {
  const dated = rows.filter((row) => row.year);
  dated.sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || (b.month ?? 0) - (a.month ?? 0));
  const newest = dated[0];
  return {
    prices: rows.length,
    priceLabel: pricesWord(rows.length),
    brands: brandsInUse(rows).length,
    repairs: new Set(rows.map((row) => row.repairSlug)).size,
    wholeJob: headlinePrices(rows).rows.length,
    updated: newest ? monthYear(newest.year, newest.month) : null,
  };
}
