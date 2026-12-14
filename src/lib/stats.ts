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

export type ChartScale = {
  axisLow: number;
  axisHigh: number;
  pinned: number[];
};

/**
 * The bar runs from the lowest price to the smaller of the 90th-percentile
 * price and twice the upper quartile. Prices above that stay off the scale.
 * The percentile is the price at that rank, so a price sitting on it stays on the bar.
 */
export function chartScale(values: number[]): ChartScale {
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 0) return { axisLow: 0, axisHigh: 1, pinned: [] };
  const axisLow = sorted[0] ?? 0;
  const axisMax = sorted[sorted.length - 1] ?? axisLow;
  const cap = Math.min(rankPrice(sorted, 0.9), rankPrice(sorted, 0.75) * 2);
  const axisHigh = cap > axisLow ? cap : axisMax;
  return { axisLow, axisHigh, pinned: sorted.filter((value) => value > axisHigh) };
}

/** Same scale as the repair chart, stretched so a shop quote is always on the line. */
export function chartAxis(values: number[], include?: number): ChartScale {
  const scale = chartScale(values);
  if (include === undefined || !Number.isFinite(include)) return scale;
  const axisLow = Math.min(scale.axisLow, include);
  const axisHigh = Math.max(scale.axisHigh, include);
  return { axisLow, axisHigh, pinned: [...values].filter((value) => value > axisHigh).sort((a, b) => a - b) };
}

/** Headline that matches how many recorded prices the quote is above. */
/** Middle half is typical. High or low stays on the track. Past the ends is outside every price. */
export function rangeBucket(quote: number, values: number[]): "under" | "low" | "typical" | "high" | "over" | "unknown" {
  if (values.length < 5) return "unknown";
  const sorted = [...values].sort((a, b) => a - b);
  const low = sorted[0] ?? quote;
  const high = sorted[sorted.length - 1] ?? quote;
  const p25 = percentile(sorted, 0.25);
  const p75 = percentile(sorted, 0.75);
  if (quote < low) return "under";
  if (quote > high) return "over";
  if (quote < p25) return "low";
  if (quote > p75) return "high";
  return "typical";
}

export function verdictTitle(higherThan: number, total: number, quote: number, lowest: number): string {
  if (total < 5) return "We can’t judge this one yet";
  if (higherThan >= total) return "Higher than every price we have";
  const share = higherThan / total;
  if (share >= 0.9) return "Higher than most";
  if (share > 0.6) return "On the high side";
  if (higherThan === 0 && quote < lowest) return "Lower than every price we have";
  if (share < 0.25) return "Lower than most";
  return "Close to the typical price";
}

function rankPrice(sorted: number[], p: number): number {
  const index = Math.min(sorted.length - 1, Math.ceil((sorted.length - 1) * p));
  return sorted[index] ?? 0;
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

/** The one typical number every page, title, and label should show. */
export function typicalAmount(values: number[]): number | null {
  if (values.length < 5) return null;
  return roundStat(median(values));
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
