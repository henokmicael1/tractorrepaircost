import ratesFile from "@/data/labor-rates.json";
import { money, sourceHost } from "./format";
import type { PriceRecord } from "./normalize";
import { median, roundStat, statPrice, headlinePrices } from "./stats";

export type GuideExample = {
  label: string;
  amount: number;
  text: string;
  sourceName: string;
  sourceUrl: string;
};

export type GuideFacts = {
  brands: { brand: string; slug: string; count: number; median: number }[];
  parts: { count: number; median: number } | null;
  labor: { count: number; median: number } | null;
  examples: GuideExample[];
  sources: { name: string; count: number }[];
  hourly: { dealer: { count: number; median: number } | null; independent: { count: number; median: number } | null };
};

function medianOf(rows: PriceRecord[]): number {
  return roundStat(median(rows.map(statPrice)));
}

function describe(row: PriceRecord): string {
  const tractor = [row.brand !== "Unknown" ? row.brand : "", row.model ?? ""].filter(Boolean).join(" ") || "a tractor";
  const who = row.provider === "dealer" ? "a dealer" : row.provider === "independent" ? "an independent shop" : "";
  const kind = row.kind === "paid" ? "paid" : "quoted";
  const when = row.year ? ` in ${row.year}` : "";
  return `${tractor}, ${kind}${who ? ` by ${who}` : ""}${when}`;
}

/** Everything the guide pages say about prices, worked out from the rows. Nothing is typed in by hand. */
export function guideFacts(rows: PriceRecord[]): GuideFacts {
  const head = headlinePrices(rows).rows;
  const byBrand = new Map<string, PriceRecord[]>();
  for (const row of head) {
    if (row.brandSlug === "unknown") continue;
    const list = byBrand.get(row.brandSlug) ?? [];
    list.push(row);
    byBrand.set(row.brandSlug, list);
  }
  const brands = [...byBrand.entries()]
    .filter(([, list]) => list.length >= 3)
    .map(([slug, list]) => ({ brand: list[0]?.brand ?? slug, slug, count: list.length, median: medianOf(list) }))
    .sort((a, b) => b.count - a.count || a.brand.localeCompare(b.brand))
    .slice(0, 4);
  const parts = rows.filter((row) => row.priceType === "parts");
  const labor = rows.filter((row) => row.priceType === "labor");

  const linked = head.filter((row) => row.sourceUrl).sort((a, b) => statPrice(a) - statPrice(b) || a.id.localeCompare(b.id));
  const picks: { label: string; row: PriceRecord }[] = [];
  const lowest = linked[0];
  const highest = linked[linked.length - 1];
  if (lowest) picks.push({ label: "Lowest", row: lowest });
  if (linked.length >= 3) {
    const target = medianOf(head);
    const middle = [...linked].sort((a, b) => Math.abs(statPrice(a) - target) - Math.abs(statPrice(b) - target) || a.id.localeCompare(b.id))[0];
    if (middle && middle !== lowest && middle !== highest) picks.push({ label: "Near the middle", row: middle });
  }
  if (highest && highest !== lowest) picks.push({ label: "Highest", row: highest });
  const examples = picks.map(({ label, row }) => ({ label, amount: statPrice(row), text: describe(row), sourceName: row.sourceName || sourceHost(row.sourceUrl) || "source", sourceUrl: row.sourceUrl ?? "" }));

  const counts = new Map<string, number>();
  for (const row of head) counts.set(row.sourceName, (counts.get(row.sourceName) ?? 0) + 1);
  const sources = [...counts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, 3);

  return {
    brands,
    parts: parts.length >= 3 ? { count: parts.length, median: medianOf(parts) } : null,
    labor: labor.length >= 3 ? { count: labor.length, median: medianOf(labor) } : null,
    examples,
    sources,
    hourly: hourlyRates(),
  };
}

type Rate = { rate: number; provider: string };

/** Hourly shop rates from the labor rates page data. */
export function hourlyRates(): GuideFacts["hourly"] {
  const rates = (ratesFile as { rates: Rate[] }).rates;
  const pick = (provider: string) => {
    const values = rates.filter((rate) => rate.provider === provider).map((rate) => rate.rate).sort((a, b) => a - b);
    return values.length >= 3 ? { count: values.length, median: roundStat(median(values)) } : null;
  };
  return { dealer: pick("dealer"), independent: pick("independent") };
}

export function brandSentence(facts: GuideFacts, subject: string): string {
  const [first, ...rest] = facts.brands;
  if (!first) return "";
  const list = rest.map((item) => `${item.brand} (${item.count} prices, median ${money(item.median)})`);
  const tail = list.length ? `, followed by ${list.slice(0, -1).join(", ")}${list.length > 1 ? " and " : ""}${list[list.length - 1]}` : "";
  return `By brand, ${first.brand} has the most prices for ${subject} (${first.count}, median ${money(first.median)})${tail}. Brand pages are linked below.`;
}

export function partsSentence(facts: GuideFacts): string {
  const bits: string[] = [];
  if (facts.parts) bits.push(`${facts.parts.count} parts-only prices (median ${money(facts.parts.median)})`);
  if (facts.labor) bits.push(`${facts.labor.count} labor-only prices (median ${money(facts.labor.median)})`);
  if (bits.length === 0) return "";
  return `We also list ${bits.join(" and ")}. They are kept out of the whole-job numbers above, but they show how a bill can split between parts and labor.`;
}

export function hourlySentence(facts: GuideFacts): string {
  const { dealer, independent } = facts.hourly;
  if (!dealer || !independent) return "";
  return `Shop hourly rates matter here too. On our labor rates page, dealers have a median of ${money(dealer.median)} an hour (${dealer.count} rates) and independent shops ${money(independent.median)} an hour (${independent.count} rates).`;
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}
