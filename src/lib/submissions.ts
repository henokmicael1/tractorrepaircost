import { sql } from "./db";
import { recordEvent } from "./events";
import type { PriceRecord, Provider } from "./normalize";
import type { DataStage } from "./stage";
import { zipStored } from "./zip";

const PENDING_CAP = 40;

/** Notes prefix on submissions made by test runs (x-trc-test: 1). They are hidden from the site and purged by tests. */
export const testTag = "[trc-test]";

type OwnerRow = {
  id: string;
  brand: string;
  brand_slug: string;
  model: string | null;
  repair: string;
  repair_slug: string;
  price_usd: number | string;
  job_year: number | string | null;
  provider: Provider | null;
  region: string | null;
  has_invoice: boolean | string | number | null;
  covers?: string | null;
  price_kind?: string | null;
  job_month?: number | string | null;
};

export async function approvedOwnerPrices(stage: DataStage): Promise<PriceRecord[]> {
  const rows = await sql<OwnerRow>(
    `select id, brand, brand_slug, model, repair, repair_slug, price_usd, job_year, provider, region,
            has_invoice, covers, price_kind, job_month
     from submissions
     where status = 'approved' and stage = $1 and (notes is null or notes not like '[trc-test]%')`,
    [stage],
  );
  return rows.map((row) => {
    const price = Number(row.price_usd);
    const year = row.job_year === null ? null : Number(row.job_year);
    const verified = flag(row.has_invoice);
    return {
      id: `owner-${row.id}`,
      brand: row.brand,
      brandSlug: row.brand_slug,
      repair: row.repair,
      repairSlug: row.repair_slug,
      model: row.model,
      price,
      priceHigh: null,
      priceType: row.covers === "parts" || row.covers === "labor" ? row.covers : "total",
      kind: row.price_kind === "quoted" ? "quoted" : "paid",
      provider: row.provider,
      year: Number.isInteger(year) ? year : null,
      month: Number.isInteger(Number(row.job_month)) ? Number(row.job_month) : null,
      region: row.region,
      sourceName: "Owner",
      sourceUrl: null,
      verified,
      origin: "owner",
    } satisfies PriceRecord;
  });
}

export async function pendingCount(stage: DataStage): Promise<number> {
  const rows = await sql<{ n: number | string }>(
    "select count(*)::int as n from submissions where status = 'pending' and stage = $1",
    [stage],
  );
  return Number(rows[0]?.n ?? 0);
}

export async function insertSubmission(input: {
  id: string;
  stage: DataStage;
  brand: string;
  brandSlug: string;
  model: string | null;
  repair: string;
  repairSlug: string;
  price: number;
  year: number | null;
  provider: Provider | null;
  region: string | null;
  invoiceMime: string | null;
  invoiceBytes: Buffer | null;
  covers?: "total" | "parts" | "labor";
  priceKind?: "paid" | "quoted";
  notes?: string | null;
}): Promise<void> {
  await sql(
    `insert into submissions (
       id, stage, brand, brand_slug, model, repair, repair_slug, price_usd, job_year, provider, region, invoice_mime, invoice_bytes, has_invoice, covers, price_kind, notes
     ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)`,
    [
      input.id,
      input.stage,
      input.brand,
      input.brandSlug,
      input.model,
      input.repair,
      input.repairSlug,
      input.price,
      input.year,
      input.provider,
      input.region,
      input.invoiceMime,
      input.invoiceBytes,
      input.invoiceBytes !== null,
      input.covers ?? "total",
      input.priceKind ?? "paid",
      input.notes ?? null,
    ],
  );
  await recordEvent({
    name: "add_submitted",
    repair: input.repairSlug,
    brand: input.brandSlug,
    bucket: input.invoiceBytes ? "photo" : "none",
  });
}

/** Removes rows made by test runs. Returns how many submissions were removed. */
export async function purgeTestRows(): Promise<{ submissions: number }> {
  const before = await sql<{ n: number | string }>("select count(*) as n from submissions where notes like '[trc-test]%'");
  await sql("delete from submissions where notes like '[trc-test]%'");
  await sql("delete from rate_events where created_at > datetime('now', '-3 hours')");
  return { submissions: Number(before[0]?.n ?? 0) };
}

export function submissionsAreFull(count: number): boolean {
  return count >= PENDING_CAP;
}

/** Photos accepted across the whole site in a rolling day, including ones later deleted. */
export const dailyPhotoCap = 20;

export async function photoDayIsOpen(): Promise<boolean> {
  const rows = await sql<{ n: number | string }>(
    `select count(*)::int as n from submissions
     where has_invoice and created_at > now() - interval '1 day'`,
  );
  return Number(rows[0]?.n ?? 0) < dailyPhotoCap;
}

export type SubmissionCard = {
  id: string;
  createdAt: string;
  status: "pending" | "approved" | "rejected";
  brand: string;
  brandSlug: string;
  model: string | null;
  repair: string;
  repairSlug: string;
  price: number;
  year: number | null;
  provider: Provider | null;
  region: string | null;
  hasInvoice: boolean;
  photoOnFile: boolean;
};

type ListRow = OwnerRow & {
  created_at: Date | string;
  status: "pending" | "approved" | "rejected";
  photo_on_file: boolean | string | number | null;
};

export async function purgeUnreviewedPhotos(): Promise<void> {
  await sql(
    `update submissions
     set invoice_bytes = null
     where status = 'pending'
       and invoice_bytes is not null
       and created_at < now() - interval '30 days'`,
  );
}

export async function listSubmissions(stage: DataStage): Promise<SubmissionCard[]> {
  await purgeUnreviewedPhotos();
  const rows = await sql<ListRow>(
    `select id, created_at, status, brand, brand_slug, model, repair, repair_slug, price_usd, job_year,
            provider, region, has_invoice, (invoice_bytes is not null) as photo_on_file
     from submissions
     where stage = $1
     order by created_at desc
     limit 200`,
    [stage],
  );
  return rows.map((row) => {
    const created = row.created_at instanceof Date ? row.created_at : new Date(row.created_at);
    const year = row.job_year === null ? null : Number(row.job_year);
    return {
      id: row.id,
      createdAt: Number.isNaN(created.getTime())
        ? ""
        : created.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      status: row.status,
      brand: row.brand,
      brandSlug: row.brand_slug,
      model: row.model,
      repair: row.repair,
      repairSlug: row.repair_slug,
      price: Number(row.price_usd),
      year: Number.isInteger(year) ? year : null,
      provider: row.provider,
      region: row.region,
      hasInvoice: flag(row.has_invoice),
      photoOnFile: flag(row.photo_on_file),
    };
  });
}

export async function decideSubmission(
  id: string,
  decision: "approved" | "rejected",
  stage: DataStage,
): Promise<{ brandSlug: string; repairSlug: string } | null> {
  const rows = await sql<{ brand_slug: string; repair_slug: string }>(
    `update submissions
     set status = $1, reviewed_at = now(), invoice_bytes = null
     where id = $2 and status = 'pending' and stage = $3
     returning brand_slug, repair_slug`,
    [decision, id, stage],
  );
  const row = rows[0];
  if (!row) return null;
  if (decision === "approved") {
    await recordEvent({ name: "add_approved", repair: row.repair_slug, brand: row.brand_slug });
  }
  return { brandSlug: row.brand_slug, repairSlug: row.repair_slug };
}

export async function invoiceFor(
  id: string,
  stage: DataStage,
): Promise<{ mime: string; bytes: Uint8Array } | null> {
  await purgeUnreviewedPhotos();
  const rows = await sql<{ invoice_mime: string | null; invoice_bytes: unknown }>(
    `select invoice_mime, invoice_bytes from submissions where id = $1 and stage = $2 and invoice_mime is not null`,
    [id, stage],
  );
  const row = rows[0];
  if (!row?.invoice_mime) return null;
  const bytes = asBytes(row.invoice_bytes);
  if (!bytes || bytes.byteLength === 0) return null;
  return { mime: row.invoice_mime, bytes };
}

const exportColumns = [
  "id",
  "created_at",
  "reviewed_at",
  "status",
  "stage",
  "brand",
  "brand_slug",
  "model",
  "repair",
  "repair_slug",
  "price_usd",
  "job_year",
  "provider",
  "region",
  "has_invoice",
  "invoice_mime",
  "invoice_file",
  "photo_status",
] as const;

/** A leading quote stops Excel and Sheets from treating the cell as a formula. */
const formulaPrefix = /^[=+\-@\t\r]/;

export function csvCell(value: unknown): string {
  let text = value == null ? "" : String(value);
  if (formulaPrefix.test(text)) text = `'${text}`;
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function isoTime(value: unknown): string {
  if (value == null || value === "") return "";
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

function invoiceExtension(mime: string): string {
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  if (mime === "image/gif") return "gif";
  return "bin";
}

type ExportDbRow = {
  id: string;
  created_at: Date | string;
  reviewed_at: Date | string | null;
  status: string;
  stage: string;
  brand: string;
  brand_slug: string;
  model: string | null;
  repair: string;
  repair_slug: string;
  price_usd: number | string;
  job_year: number | string | null;
  provider: string | null;
  region: string | null;
  invoice_mime: string | null;
  has_invoice: boolean | string | number | null;
  photo_on_file: boolean | string | number | null;
};

export async function submissionCsv(): Promise<string> {
  await purgeUnreviewedPhotos();
  const rows = await sql<ExportDbRow>(
    `select id, created_at, reviewed_at, status, stage, brand, brand_slug, model, repair, repair_slug,
            price_usd, job_year, provider, region, has_invoice, invoice_mime,
            (invoice_bytes is not null) as photo_on_file
     from submissions
     order by created_at asc`,
  );
  const lines = [exportColumns.join(",")];
  for (const row of rows) {
    const onFile = flag(row.photo_on_file);
    const hadPhoto = flag(row.has_invoice) || Boolean(row.invoice_mime);
    const invoiceFile = onFile && row.invoice_mime ? `${row.id}.${invoiceExtension(row.invoice_mime)}` : "";
    const photoStatus = !hadPhoto ? "" : onFile ? "on file" : row.status === "pending" ? "purged before review" : "deleted after review";
    lines.push(
      [
        row.id,
        isoTime(row.created_at),
        isoTime(row.reviewed_at),
        row.status,
        row.stage,
        row.brand,
        row.brand_slug,
        row.model ?? "",
        row.repair,
        row.repair_slug,
        String(row.price_usd),
        row.job_year == null ? "" : String(row.job_year),
        row.provider ?? "",
        row.region ?? "",
        hadPhoto ? "yes" : "no",
        row.invoice_mime ?? "",
        invoiceFile,
        photoStatus,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return `${lines.join("\r\n")}\r\n`;
}

export async function invoiceArchive(): Promise<Uint8Array> {
  await purgeUnreviewedPhotos();
  const rows = await sql<{ id: string; invoice_mime: string | null; invoice_bytes: unknown }>(
    `select id, invoice_mime, invoice_bytes
     from submissions
     where invoice_mime is not null
     order by created_at asc`,
  );
  const files: { name: string; data: Uint8Array }[] = [];
  for (const row of rows) {
    if (!row.invoice_mime) continue;
    const bytes = asBytes(row.invoice_bytes);
    if (!bytes || bytes.byteLength === 0) continue;
    files.push({ name: `${row.id}.${invoiceExtension(row.invoice_mime)}`, data: bytes });
  }
  return zipStored(files);
}

function flag(value: unknown): boolean {
  return value === true || value === "t" || value === "true" || value === 1 || value === "1";
}

function asBytes(value: unknown): Uint8Array | null {
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  if (value instanceof Uint8Array) return value;
  if (typeof value === "string") {
    const hex = value.startsWith("\\x") ? value.slice(2) : null;
    if (hex && /^[0-9a-fA-F]*$/.test(hex) && hex.length % 2 === 0) {
      return Uint8Array.from(Buffer.from(hex, "hex"));
    }
  }
  return null;
}
