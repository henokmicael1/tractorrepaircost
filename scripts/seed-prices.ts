import { readFileSync, writeFileSync } from "node:fs";
import { parse } from "csv-parse/sync";
import { dedupeKey, normalizeRow, storedPriceType, type PriceRecord } from "../src/lib/normalize";

const csvPath = process.argv[2] ?? "/cursor/stores/self/handoff/design-v4/prices_combined.csv";
const laborPath = process.argv[3] ?? "/cursor/stores/self/handoff/design-v4/labor_rates.csv";

const raw = parse(readFileSync(csvPath, "utf8"), { columns: true, skip_empty_lines: true, relax_quotes: true }) as Record<string, string>[];
const dropped = new Map<string, number>();
const prices: PriceRecord[] = [];
const seen = new Set<string>();
for (const row of raw) {
  if ((row.audit_status ?? "").trim().toLowerCase() === "removed") {
    dropped.set("removed", (dropped.get("removed") ?? 0) + 1);
    continue;
  }
  const result = normalizeRow(row);
  if (!result.ok) {
    dropped.set(result.reason, (dropped.get(result.reason) ?? 0) + 1);
    continue;
  }
  const key = dedupeKey(result.price);
  if (seen.has(key)) {
    dropped.set("duplicate", (dropped.get("duplicate") ?? 0) + 1);
    continue;
  }
  seen.add(key);
  prices.push(result.price);
}

writeFileSync("src/data/prices.json", JSON.stringify({ prices }, null, 2) + "\n");

function sqlText(value: string | null): string {
  if (value === null) return "null";
  return `'${value.replaceAll("'", "''")}'`;
}

const inserts = prices.map((price) => {
  return `insert into seed_prices (id, brand, brand_slug, repair, repair_slug, model, price_usd, price_high, price_type, kind, provider, job_year, job_month, region, source_name, source_url, verified) values (${[
    sqlText(price.id),
    sqlText(price.brand),
    sqlText(price.brandSlug),
    sqlText(price.repair),
    sqlText(price.repairSlug),
    sqlText(price.model),
    String(price.price),
    price.priceHigh === null ? "null" : String(price.priceHigh),
    sqlText(storedPriceType(price.priceType)),
    sqlText(price.kind),
    sqlText(price.provider),
    price.year === null ? "null" : String(price.year),
    price.month == null ? "null" : String(price.month),
    sqlText(price.region),
    sqlText(price.sourceName),
    sqlText(price.sourceUrl),
    price.verified ? "1" : "0",
  ].join(", ")});`;
});

const sql = `-- Replaces imported seed prices. Owner submissions are a different table and are left alone.
-- Idempotent: running this file again deletes and reinserts only seed_prices.
create table if not exists seed_prices (
  id text primary key,
  brand text not null,
  brand_slug text not null,
  repair text not null,
  repair_slug text not null,
  model text,
  price_usd integer not null,
  price_high integer,
  price_type text not null,
  kind text not null,
  provider text,
  job_year integer,
  job_month integer,
  region text,
  source_name text not null,
  source_url text,
  verified integer not null default 0
);
delete from seed_prices;
${inserts.join("\n")}
`;
writeFileSync("migrations/d1/0003_seed_prices.sql", sql);

const laborRows = parse(readFileSync(laborPath, "utf8"), { columns: true, skip_empty_lines: true, relax_quotes: true }) as Record<string, string>[];
const labor = laborRows.map((row) => ({
  rate: Math.round(Number(row.rate_usd_per_hour)),
  rateType: row.rate_type,
  shop: row.shop,
  provider: row.provider === "dealer" ? "dealer" : "independent",
  brand: row.brand || null,
  city: row.city || null,
  state: row.state || null,
  sourceUrl: row.source_url,
  asOf: row.as_of,
  note: row.note || null,
}));
writeFileSync("src/data/labor-rates.json", JSON.stringify({ rates: labor }, null, 2) + "\n");

console.log(JSON.stringify({ kept: prices.length, dropped: Object.fromEntries(dropped), labor: labor.length }, null, 2));
