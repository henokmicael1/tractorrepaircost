import type { PriceRecord, Provider } from "./normalize";

export type QuoteBand = "low" | "typical" | "high";

export function statPrice(price: PriceRecord): number {
  if (price.priceHigh !== null && price.priceHigh > price.price) {
    return Math.round((price.price + price.priceHigh) / 2);
  }
  return price.price;
}

export function median(values: number[]): number {
  if (values.length === 0) throw new Error("median of empty list");
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid] ?? 0;
  return Math.round(((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2);
}

export type Summary = { low: number; high: number; median: number; count: number };

export function summarize(prices: PriceRecord[]): Summary {
  const values = prices.map(statPrice);
  const sorted = [...values].sort((a, b) => a - b);
  return {
    low: sorted[0] ?? 0,
    high: sorted[sorted.length - 1] ?? 0,
    median: median(values),
    count: values.length,
  };
}

/** Prices used for the typical number. Full-job totals win when there are at least three. */
export function headlinePrices(prices: PriceRecord[]): { rows: PriceRecord[]; partialsSeparate: boolean } {
  const totals = prices.filter((price) => price.priceType === "total");
  if (totals.length >= 3 && totals.length !== prices.length) {
    return { rows: totals, partialsSeparate: true };
  }
  return { rows: prices, partialsSeparate: false };
}

export function shareBelow(quote: number, values: number[]): number {
  if (values.length === 0) return 0;
  let score = 0;
  for (const value of values) {
    if (value < quote) score += 1;
    else if (value === quote) score += 0.5;
  }
  return score / values.length;
}

export function quoteBand(share: number): QuoteBand {
  if (share < 0.25) return "low";
  if (share > 0.75) return "high";
  return "typical";
}

export function providerMedian(prices: PriceRecord[], provider: Provider): number | null {
  const values = prices.filter((price) => price.provider === provider).map(statPrice);
  if (values.length < 2) return null;
  return median(values);
}

export function commonModel(prices: PriceRecord[]): string | null {
  const counts = new Map<string, number>();
  let known = 0;
  for (const price of prices) {
    if (!price.model) continue;
    known += 1;
    counts.set(price.model, (counts.get(price.model) ?? 0) + 1);
  }
  let best: string | null = null;
  let bestCount = 0;
  for (const [model, count] of counts) {
    if (count > bestCount) {
      best = model;
      bestCount = count;
    }
  }
  if (!best || known === 0 || bestCount < 2 || bestCount / known < 0.3) return null;
  return best;
}
