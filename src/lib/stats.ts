import type { PriceRecord, Provider } from "./normalize";

export type QuoteBand = "low" | "typical" | "high";
export type Tier = "none" | "too-few" | "few" | "early" | "typical";
export type Verdict = "unknown" | "low" | "usual" | "high" | "veryhigh";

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

/** Whole-job prices only. Do-it-yourself rows stay out of the typical price. */
export function headlinePrices(prices: PriceRecord[]): { rows: PriceRecord[]; partialsSeparate: boolean } {
  const rows = prices.filter((price) => price.priceType === "total" && price.provider !== "diy");
  const partials = prices.some((price) => price.priceType !== "total");
  return { rows, partialsSeparate: partials };
}

export function tierFor(count: number): Tier {
  if (count <= 0) return "none";
  if (count <= 2) return "too-few";
  if (count <= 4) return "few";
  if (count <= 9) return "early";
  return "typical";
}

export function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const index = (sorted.length - 1) * p;
  const low = Math.floor(index);
  const high = Math.ceil(index);
  const left = sorted[low] ?? 0;
  const right = sorted[high] ?? left;
  if (low === high) return left;
  return left + (right - left) * (index - low);
}

export function roundStat(value: number): number {
  if (value < 1000) return Math.round(value / 10) * 10;
  return Math.round(value / 50) * 50;
}

export type VerdictResult = {
  verdict: Verdict;
  higherThan: number;
  total: number;
};

/** Compare a quote with whole-job prices. Under 5 prices, never call it high or low. */
export function judgeQuote(quote: number, values: number[]): VerdictResult {
  const sorted = [...values].sort((a, b) => a - b);
  const total = sorted.length;
  const higherThan = sorted.filter((value) => value < quote).length;
  if (total < 5) return { verdict: "unknown", higherThan, total };
  const middle = median(sorted);
  const lowest = sorted[0] ?? quote;
  const highest = sorted[sorted.length - 1] ?? quote;
  if (total < 10) {
    if (quote < lowest || quote < middle * 0.75) return { verdict: "low", higherThan, total };
    if (quote > highest) return { verdict: "veryhigh", higherThan, total };
    if (quote > middle * 1.25) return { verdict: "high", higherThan, total };
    return { verdict: "usual", higherThan, total };
  }
  const p25 = percentile(sorted, 0.25);
  const p75 = percentile(sorted, 0.75);
  const p90 = percentile(sorted, 0.9);
  if (quote < p25) return { verdict: "low", higherThan, total };
  if (quote <= p75) return { verdict: "usual", higherThan, total };
  if (quote <= p90) return { verdict: "high", higherThan, total };
  return { verdict: "veryhigh", higherThan, total };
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

export function providerMedian(prices: PriceRecord[], provider: Provider, minimum = 3): number | null {
  const values = prices.filter((price) => price.provider === provider).map(statPrice);
  if (values.length < minimum) return null;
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
