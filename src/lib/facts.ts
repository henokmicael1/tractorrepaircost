import { pricesWord } from "./format";
import type { PriceRecord } from "./normalize";
import { monthYear } from "./present";
import { headlinePrices } from "./stats";

/** Every public count comes from this function so pages cannot drift apart. */
export function siteFacts(rows: PriceRecord[]) {
  const dated = rows.filter((row) => row.year);
  dated.sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || (b.month ?? 0) - (a.month ?? 0));
  const newest = dated[0];
  return {
    prices: rows.length,
    priceLabel: pricesWord(rows.length),
    brands: new Set(rows.filter((row) => row.brandSlug !== "unknown").map((row) => row.brandSlug)).size,
    repairs: new Set(rows.map((row) => row.repairSlug)).size,
    wholeJob: headlinePrices(rows).rows.length,
    updated: newest ? monthYear(newest.year, newest.month) : null,
  };
}
