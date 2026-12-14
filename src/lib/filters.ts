import type { PriceRecord } from "./normalize";
import { stamp } from "./present";

export type PriceQuery = {
  paid?: string;
  quoted?: string;
  since?: string;
  by?: string;
  sort?: string;
};

export function applyFilters(prices: PriceRecord[], query: PriceQuery): PriceRecord[] {
  let rows = prices.slice();
  if (query.paid === "1") rows = rows.filter((price) => price.kind === "paid");
  if (query.quoted === "1") rows = rows.filter((price) => price.kind === "quoted");
  if (query.by === "dealer" || query.by === "independent" || query.by === "diy") {
    rows = rows.filter((price) => price.provider === query.by);
  }
  if (query.since === "2021") rows = rows.filter((price) => (price.year ?? 0) >= 2021);
  if (query.sort === "low") rows.sort((a, b) => a.price - b.price);
  else if (query.sort === "high") rows.sort((a, b) => b.price - a.price);
  else rows.sort((a, b) => stamp(b.year, b.month) - stamp(a.year, a.month) || b.price - a.price);
  return rows;
}

export function filtersActive(query: PriceQuery): boolean {
  return query.paid === "1" || query.quoted === "1" || query.since === "2021" || Boolean(query.by);
}
