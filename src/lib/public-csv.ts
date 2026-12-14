import { publicRegion } from "./format";
import type { PriceRecord } from "./normalize";
import { csvCell } from "./submissions";

/** Where the file lives. It is a plain static file, written at build time, so it costs no CPU to serve. */
export const CSV_PATH = "/data/tractor-repair-prices.csv";
export const CSV_FILE = "public/data/tractor-repair-prices.csv";

const COLUMNS = [
  "id",
  "brand",
  "model",
  "repair",
  "price_usd",
  "price_high_usd",
  "price_type",
  "paid_or_quoted",
  "provider",
  "year",
  "month",
  "state",
  "source_name",
  "source_url",
  "verified_with_invoice",
] as const;

export const CSV_FIELDS: { name: (typeof COLUMNS)[number]; meaning: string }[] = [
  { name: "id", meaning: "Stable id for the row." },
  { name: "brand", meaning: "Tractor maker. Unknown when the post did not say." },
  { name: "model", meaning: "Tractor model when the post named one, otherwise empty." },
  { name: "repair", meaning: "The repair type, the same names as the repair pages." },
  { name: "price_usd", meaning: "Price in US dollars. When a range was given, the low end." },
  { name: "price_high_usd", meaning: "High end when the source gave a range, otherwise empty." },
  { name: "price_type", meaning: "whole job, parts only or labor only. Only whole-job prices go into typical prices." },
  { name: "paid_or_quoted", meaning: "paid means the poster said they paid it. quoted means a shop said it would charge it." },
  { name: "provider", meaning: "dealer, independent or diy when the post said who did the work, otherwise empty." },
  { name: "year", meaning: "Year of the post or job, when known." },
  { name: "month", meaning: "Month (1 to 12), when known." },
  { name: "state", meaning: "US state, when the post gave one." },
  { name: "source_name", meaning: "Where the price was reported, such as a forum." },
  { name: "source_url", meaning: "Link to the original post. Open it to check the price." },
  { name: "verified_with_invoice", meaning: "true when the owner also sent an invoice photo that a person checked." },
];

const typeLabel: Record<string, string> = { total: "whole job", parts: "parts only", labor: "labor only" };

/** One header line plus one line per price. Text cells are protected against spreadsheet formulas. */
export function publicCsv(rows: PriceRecord[]): string {
  const sorted = [...rows].sort(
    (a, b) => a.brand.localeCompare(b.brand) || a.repair.localeCompare(b.repair) || a.priceType.localeCompare(b.priceType) || a.price - b.price || a.id.localeCompare(b.id),
  );
  const lines = [COLUMNS.join(",")];
  for (const row of sorted) {
    lines.push(
      [
        row.id,
        row.brand,
        row.model ?? "",
        row.repair,
        row.price,
        row.priceHigh !== null && row.priceHigh > row.price ? row.priceHigh : "",
        typeLabel[row.priceType] ?? row.priceType,
        row.kind === "unclear" ? "" : row.kind,
        row.provider ?? "",
        row.year ?? "",
        row.month ?? "",
        publicRegion(row.region) ?? "",
        row.sourceName,
        row.sourceUrl ?? "",
        row.verified ? "true" : "false",
      ]
        .map((cell) => csvCell(cell))
        .join(","),
    );
  }
  return lines.join("\r\n") + "\r\n";
}
