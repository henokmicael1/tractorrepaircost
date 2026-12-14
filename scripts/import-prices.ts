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
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parse } from "csv-parse/sync";
import { dedupeKey, normalizeRow, type DropReason, type PriceRecord } from "../src/lib/normalize";
import { minPrices } from "../src/config";
import { groupPages, totalJobPrices } from "../src/lib/groups";
import { headlinePrices, summarize } from "../src/lib/stats";
import { money } from "../src/lib/format";

const root = process.cwd();

async function defaultFiles(): Promise<string[]> {
  return [path.join(root, "data", "prices_vetted.csv")];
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

  const threshold = minPrices();
  const pages = groupPages(kept, threshold);

  console.log(`Read ${read} rows from ${files.length} file${files.length === 1 ? "" : "s"}`);
  console.log(`Kept ${kept.length}`);
  console.log(
    `Dropped ${read - kept.length} (brand ${drops.brand}, repair ${drops.repair}, price ${drops.price}, url ${drops.url}, currency ${drops.currency}, duplicate ${drops.duplicate})`,
  );
  console.log(`Pages with at least ${threshold} whole-job prices:`);
  for (const page of pages) {
    const summary = summarize(headlinePrices(page.prices).rows);
    const where = page.scope === "all" ? "all brands" : page.brand;
    console.log(`  ${summary.count} whole-job (${totalJobPrices(page.prices).length})  typical ${money(summary.median)}  ${where} ${page.repair.toLowerCase()}`);
  }
  if (pages.length === 0) console.log("  (none)");
  console.log(`Wrote ${path.relative(root, outPath)}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
