import { mkdir, writeFile } from "node:fs/promises";
import { importedPrices } from "../src/lib/catalog";
import { prepared } from "../src/lib/prepared";
import { CSV_FILE, publicCsv } from "../src/lib/public-csv";

await writeFile("public/search.json", JSON.stringify(prepared.search));
// The public data file. Static, so serving it costs the Worker nothing.
await mkdir("public/data", { recursive: true });
await writeFile(CSV_FILE, publicCsv(importedPrices()));
