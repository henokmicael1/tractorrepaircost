import { money } from "./format";
import type { PriceRecord } from "./normalize";
import { median, percentile, roundStat, statPrice, headlinePrices } from "./stats";

/**
 * Search-facing wording. Every number here comes from the price rows passed in.
 * Nothing is invented: counts, ranges, medians and years are all computed from the data.
 */

const repairLabels: Record<string, string> = {
  "clutch-replacement": "Clutch Replacement",
  "hydraulic-cylinder-reseal": "Hydraulic Cylinder Reseal",
  "loader-cylinder-reseal": "Loader Cylinder Reseal",
  injectors: "Injector Repair",
  "hydrostatic-transmission": "Hydrostatic Transmission Repair",
  "front-axle-and-steering": "Front Axle and Steering Repair",
  "dpf-def-egr-emissions": "DPF, DEF and EGR Emissions Repair",
  "starter-and-alternator": "Starter and Alternator Repair",
  "transmission-and-rear-end": "Transmission and Rear End Repair",
  "head-gasket": "Head Gasket Replacement",
  tires: "Tire Repair and Replacement",
  "engine-rebuild": "Engine Rebuild",
  "engine-replacement": "Engine Replacement",
  brakes: "Brake Repair",
  pto: "PTO Repair",
  "50-hour-service": "50-Hour Service",
  "fuel-system": "Fuel System Repair",
  "hydraulic-pump": "Hydraulic Pump Repair",
  "cooling-system": "Cooling System Repair",
  "electrical-system": "Electrical System Repair",
  "front-axle-seal": "Front Axle Seal Repair",
  "valve-adjustment": "Valve Adjustment",
  "clutch-cable-repair": "Clutch Cable Repair",
  other: "Other Repairs",
};

const acronyms = new Set(["DPF", "DEF", "EGR", "PTO", "HST"]);

function titleCase(text: string): string {
  return text.replace(/\w[\w'-]*/g, (word) => (acronyms.has(word.toUpperCase()) ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()));
}

/** "Clutch Replacement", "Hydrostatic Transmission Repair". Used in titles and headings. */
export function repairLabel(slug: string, fallbackName = ""): string {
  return repairLabels[slug] ?? (fallbackName ? titleCase(fallbackName.replace(/\s*\([^)]*\)/g, "")) : titleCase(slug.replace(/-/g, " ")));
}

/** Same label for the middle of a sentence: "clutch replacement", "PTO repair". */
export function repairPhrase(slug: string, fallbackName = ""): string {
  return repairLabel(slug, fallbackName)
    .split(" ")
    .map((word) => (acronyms.has(word.replace(/,$/, "")) ? word : word.toLowerCase()))
    .join(" ");
}

/** A repair that is a catch-all bucket. Its pages stay out of search. */
export function isCatchAllRepair(slug: string): boolean {
  return slug === "other";
}

export type SeoStats = {
  count: number;
  low: number;
  high: number;
  median: number;
  p25: number;
  p75: number;
  paid: number;
  quoted: number;
  yearMin: number | null;
  yearMax: number | null;
  dealer: { count: number; median: number } | null;
  independent: { count: number; median: number } | null;
  models: string[];
};

/** Whole-job prices only, the same rows the page headline uses. */
export function seoStats(rows: PriceRecord[]): SeoStats {
  const head = headlinePrices(rows).rows;
  const values = head.map(statPrice).sort((a, b) => a - b);
  const years = head.map((row) => row.year).filter((year): year is number => typeof year === "number");
  const group = (provider: string) => {
    const set = head.filter((row) => row.provider === provider).map(statPrice).sort((a, b) => a - b);
    return set.length >= 2 ? { count: set.length, median: roundStat(median(set)) } : null;
  };
  const modelCounts = new Map<string, number>();
  for (const row of head) if (row.model) modelCounts.set(row.model, (modelCounts.get(row.model) ?? 0) + 1);
  return {
    count: head.length,
    low: values[0] ?? 0,
    high: values[values.length - 1] ?? 0,
    median: values.length ? roundStat(median(values)) : 0,
    p25: values.length >= 5 ? roundStat(percentile(values, 0.25)) : 0,
    p75: values.length >= 5 ? roundStat(percentile(values, 0.75)) : 0,
    paid: head.filter((row) => row.kind === "paid").length,
    quoted: head.filter((row) => row.kind === "quoted").length,
    yearMin: years.length ? Math.min(...years) : null,
    yearMax: years.length ? Math.max(...years) : null,
    dealer: group("dealer"),
    independent: group("independent"),
    models: [...modelCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name).slice(0, 4),
  };
}

function years(stats: SeoStats): string {
  if (stats.yearMin === null || stats.yearMax === null) return "";
  return stats.yearMin === stats.yearMax ? String(stats.yearMin) : `${stats.yearMin}–${stats.yearMax}`;
}

function realPrices(count: number): string {
  return count === 1 ? "1 Real Price" : `${count} Real Prices`;
}

const SUFFIX = " | TractorRepairCost";
/** Longest title we aim for. Search results show about 60 characters. */
export const TITLE_TARGET = 64;

/**
 * "Kubota Clutch Replacement Cost: $1,381–$6,718 (11 prices)". Keeps the real range and count, and drops
 * pieces until the title is about 60 characters so search results do not cut it off.
 */
export function costTitle(subject: string, stats: SeoStats): string {
  if (stats.count === 0) return `${subject} Cost`;
  const range = stats.low === stats.high ? money(stats.low) : `${money(stats.low)}–${money(stats.high)}`;
  const options = [
    `${subject} Cost: ${range} (${stats.count === 1 ? "1 price" : `${stats.count} prices`})`,
    `${subject} Cost: ${range}`,
    `${subject} Cost: ${realPrices(stats.count)}`,
    `${subject} Cost`,
  ];
  return options.find((option) => option.length <= TITLE_TARGET) ?? options[options.length - 1] ?? `${subject} Cost`;
}

export function costTitleBrand(name: string, count: number): string {
  const base = count > 0 ? `${name} Tractor Repair Costs: ${realPrices(count)}` : `${name} Tractor Repair Costs`;
  const branded = `${base}${SUFFIX}`;
  return branded.length <= 68 ? branded : base;
}

/** Fits as many phrases as it can under 160 characters. */
export function fitDescription(lead: string, extras: string[], tail: string): string {
  let out = lead + tail;
  for (const extra of extras) {
    const next = lead + extra + tail;
    if (next.length > 160) break;
    out = next;
  }
  return out.slice(0, 160);
}

/** At most 160 characters. */
export function costDescription(phrase: string, stats: SeoStats): string {
  if (stats.count === 0) return `Prices for ${phrase}. Each price links to its source.`;
  const kinds = stats.quoted === 0 ? "All paid" : stats.paid === 0 ? "All quotes" : `${stats.paid} paid, ${stats.quoted} quoted`;
  const span = years(stats);
  const range = stats.low === stats.high ? `${money(stats.low)}` : `${money(stats.low)} to ${money(stats.high)}`;
  const text = `${stats.count === 1 ? "1 real price" : stats.count + " real prices"} for ${phrase}: ${range}, median ${money(stats.median)}. ${kinds}${span ? ", " + span : ""}. Every price links to its source.`;
  if (text.length <= 160) return text;
  return `${stats.count} real prices for ${phrase}: ${range}, median ${money(stats.median)}. Every price links to its source.`.slice(0, 160);
}

/** Short factual paragraph for the top of a price page. */
export function costIntro(lower: string, stats: SeoStats): string {
  if (stats.count === 0) return "";
  const parts: string[] = [];
  parts.push(
    stats.count === 1
      ? `We have one whole-job price for ${lower}: ${money(stats.low)}.`
      : `We have ${stats.count} whole-job prices for ${lower}, from ${money(stats.low)} to ${money(stats.high)}. The median is ${money(stats.median)}.`,
  );
  if (stats.p25 && stats.p75) parts.push(`The middle half of prices fall between ${money(stats.p25)} and ${money(stats.p75)}.`);
  const kinds =
    stats.count === 1
      ? stats.quoted === 0
        ? "It was a paid price."
        : "It was a quote."
      : stats.quoted === 0
        ? `All ${stats.count} were paid prices.`
        : stats.paid === 0
          ? `All ${stats.count} were quotes.`
          : `${stats.paid} were prices owners paid and ${stats.quoted} were quotes.`;
  const span = years(stats);
  parts.push(span ? `${kinds} They date from ${span.replace("–", " to ")}.` : kinds);
  if (stats.dealer && stats.independent) {
    parts.push(`Dealer prices have a median of ${money(stats.dealer.median)} (${stats.dealer.count} prices) and independent shops ${money(stats.independent.median)} (${stats.independent.count} prices).`);
  }
  if (stats.models.length >= 2) parts.push(`Models named in these prices include ${stats.models.slice(0, 3).join(", ")}.`);
  return parts.join(" ");
}

export type Faq = { question: string; answer: string };

/** Questions answered straight from the numbers. Shown on the page and repeated in FAQPage markup. */
export function costFaqs(lower: string, stats: SeoStats): Faq[] {
  if (stats.count < 3) return [];
  const out: Faq[] = [
    {
      question: `How much does ${lower} cost?`,
      answer: `Across ${stats.count} reported prices, ${lower} ran from ${money(stats.low)} to ${money(stats.high)}, with a median of ${money(stats.median)}.${stats.p25 && stats.p75 ? ` The middle half paid ${money(stats.p25)} to ${money(stats.p75)}.` : ""}`,
    },
    {
      question: `Are the ${lower} prices paid or quoted?`,
      answer: `${stats.paid} of the ${stats.count} prices were paid by owners and ${stats.quoted} were quotes from a shop. A quote is what a shop said it would charge, which is not always what the owner ended up paying.`,
    },
  ];
  if (stats.dealer && stats.independent) {
    out.push({
      question: `Is ${lower} cheaper at an independent shop than a dealer?`,
      answer: `In these prices, dealers have a median of ${money(stats.dealer.median)} across ${stats.dealer.count} prices and independent shops ${money(stats.independent.median)} across ${stats.independent.count} prices. The jobs are not identical, so use this as a rough guide.`,
    });
  }
  return out;
}

export const socialImages = [{ url: "/og.png", width: 1200, height: 630, alt: "TractorRepairCost: real tractor repair prices owners paid" }];

/** Safe to place inside a script tag. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

declare const __TRC_DATA_LASTMOD__: string;
declare const __TRC_BUILD_DATE__: string;

/** Day the price data last changed in git (YYYY-MM-DD). Falls back to the build day. */
export function dataLastModified(): string {
  if (typeof __TRC_DATA_LASTMOD__ === "string") return __TRC_DATA_LASTMOD__;
  return typeof __TRC_BUILD_DATE__ === "string" ? __TRC_BUILD_DATE__ : new Date().toISOString().slice(0, 10);
}

export function buildDate(): string {
  return typeof __TRC_BUILD_DATE__ === "string" ? __TRC_BUILD_DATE__ : new Date().toISOString().slice(0, 10);
}

export function crumbList(origin: string, crumbs: { href?: string; label: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.label,
      ...(crumb.href ? { item: `${origin}${crumb.href === "/" ? "" : crumb.href}` } : {}),
    })),
  };
}

export function priceDataset(input: { origin: string; path: string; name: string; description: string; stats: SeoStats; keywords: string[]; modified: string }) {
  const { stats } = input;
  const span = stats.yearMin !== null && stats.yearMax !== null ? `${stats.yearMin}/${stats.yearMax}` : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: input.name,
    description: input.description,
    url: `${input.origin}${input.path}`,
    isAccessibleForFree: true,
    inLanguage: "en",
    keywords: input.keywords,
    creator: { "@type": "Organization", name: "TractorRepairCost", url: input.origin },
    dateModified: input.modified,
    ...(span ? { temporalCoverage: span } : {}),
    spatialCoverage: "United States",
    measurementTechnique: "Prices reported in public forum posts and by owners, each linked to its source and checked against it.",
    variableMeasured: [
      {
        "@type": "PropertyValue",
        name: "Repair price (whole job)",
        unitText: "USD",
        minValue: stats.low,
        maxValue: stats.high,
        description: `Median ${stats.median} USD across ${stats.count} prices.`,
      },
    ],
  };
}

/** Kept for older callers. */
export function priceMeta(subject: string, rows: number[], tier: string): { title: string; description: string } {
  const typical = rows.length ? roundStat(median(rows)) : null;
  const show = typical !== null && tier !== "none" && tier !== "too-few" && tier !== "few";
  return {
    title: show ? `${subject} cost: ${money(typical)} typical (${rows.length} real prices)` : `${subject} cost: ${rows.length} real prices`,
    description: show ? `${rows.length} prices for ${subject}. Typical: ${money(typical)}. Each price links to its source.` : `Prices for ${subject}. Each price links to its source.`,
  };
}
