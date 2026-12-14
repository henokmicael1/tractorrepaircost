/**
 * Load a forum price CSV into src/data/prices.json.
 *
 *   npm run import
 *   npm run import -- path/to/newer.csv
 *   npm run import -- one.csv two.csv
 *
 * Files are merged and deduped. The JSON replaces the previous import.
 * Snippets and thread text are never written.
 */
import { readFile, writeFile, readdir } from "node:fs/promises";
import path from "node:path";
import { parse } from "csv-parse/sync";
import { dedupeKey, normalizeRow, type DropReason, type PriceRecord } from "../src/lib/normalize";
import { minPrices } from "../src/config";

const root = process.cwd();

async function defaultFiles(): Promise<string[]> {
  const folder = path.join(root, "data", "samples");
  const names = (await readdir(folder)).filter((name) => name.toLowerCase().endsWith(".csv")).sort();
  return names.map((name) => path.join(folder, name));
}

async function main(): Promise<void> {
  const args = process.argv.slice(2).filter((arg) => arg !== "--");
  const files = args.length > 0 ? args.map((file) => path.resolve(file)) : await defaultFiles();
  if (files.length === 0) {
    console.error("No CSV files found. Pass a path: npm run import -- prices.csv");
    process.exit(1);
  }

  const drops: Record<DropReason | "duplicate", number> = {
    brand: 0,
    repair: 0,
    price: 0,
    url: 0,
    currency: 0,
    duplicate: 0,
  };
  const seen = new Set<string>();
  const kept: PriceRecord[] = [];
  let read = 0;

  for (const file of files) {
    const text = await readFile(file, "utf8");
    const rows = parse(text, {
      columns: true,
      skip_empty_lines: true,
      bom: true,
      relax_column_count: true,
      trim: true,
    }) as Record<string, string>[];
    read += rows.length;
    for (const row of rows) {
      const result = normalizeRow(row);
      if (!result.ok) {
        drops[result.reason] += 1;
        continue;
      }
      const key = dedupeKey(result.price);
      if (seen.has(key)) {
        drops.duplicate += 1;
        continue;
      }
      seen.add(key);
      kept.push(result.price);
    }
  }

  kept.sort(
    (a, b) =>
      a.brandSlug.localeCompare(b.brandSlug) ||
      a.repairSlug.localeCompare(b.repairSlug) ||
      (a.year ?? 0) - (b.year ?? 0) ||
      a.price - b.price ||
      (a.sourceUrl ?? "").localeCompare(b.sourceUrl ?? ""),
  );

  const forbidden = ["snippet", "quote_snippet", "thread_title", "repair_src", "quote"];
  for (const price of kept) {
    for (const key of forbidden) {
      if (key in price) throw new Error(`refusing to write forum text field ${key}`);
    }
  }

  const outPath = path.join(root, "src", "data", "prices.json");
  await writeFile(outPath, `${JSON.stringify({ prices: kept }, null, 2)}\n`);

  const counts = new Map<string, { label: string; count: number }>();
  for (const price of kept) {
    const key = `${price.brandSlug}/${price.repairSlug}`;
    const existing = counts.get(key);
    if (existing) existing.count += 1;
    else counts.set(key, { label: `${price.brand} ${price.repair.toLowerCase()}`, count: 1 });
  }
  const threshold = minPrices();
  const pages = [...counts.values()].filter((item) => item.count >= threshold).sort((a, b) => b.count - a.count);

  console.log(`Read ${read} rows from ${files.length} file${files.length === 1 ? "" : "s"}`);
  console.log(`Kept ${kept.length}`);
  console.log(
    `Dropped ${read - kept.length} (brand ${drops.brand}, repair ${drops.repair}, price ${drops.price}, url ${drops.url}, currency ${drops.currency}, duplicate ${drops.duplicate})`,
  );
  console.log(`Pages at ${threshold} or more prices:`);
  for (const page of pages) console.log(`  ${page.count}\t${page.label}`);
  if (pages.length === 0) console.log("  (none)");
  console.log(`Wrote ${path.relative(root, outPath)}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
