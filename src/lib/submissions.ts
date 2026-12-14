import { sql } from "./db";
import type { PriceRecord, Provider } from "./normalize";
import type { DataStage } from "./stage";
import { zipStored } from "./zip";

const PENDING_CAP = 40;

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
};

export async function approvedOwnerPrices(stage: DataStage): Promise<PriceRecord[]> {
  const rows = await sql<OwnerRow>(
    `select id, brand, brand_slug, model, repair, repair_slug, price_usd, job_year, provider, region,
            (invoice_mime is not null) as has_invoice
     from submissions
     where status = 'approved' and stage = $1`,
    [stage],
  );
  return rows.map((row) => {
    const price = Number(row.price_usd);
    const year = row.job_year === null ? null : Number(row.job_year);
    const verified = row.has_invoice === true || row.has_invoice === "t" || row.has_invoice === "true" || row.has_invoice === 1;
    return {
      id: `owner-${row.id}`,
      brand: row.brand,
      brandSlug: row.brand_slug,
      repair: row.repair,
      repairSlug: row.repair_slug,
      model: row.model,
      price,
      priceHigh: null,
      priceType: row.provider === "diy" ? "parts" : "total",
      kind: "paid",
      provider: row.provider,
      year: Number.isInteger(year) ? year : null,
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
  provider: Provider;
  region: string | null;
  invoiceMime: string | null;
  invoiceBytes: Buffer | null;
}): Promise<void> {
  await sql(
    `insert into submissions (
       id, stage, brand, brand_slug, model, repair, repair_slug, price_usd, job_year, provider, region, invoice_mime, invoice_bytes
     ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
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
    ],
  );
}

export function submissionsAreFull(count: number): boolean {
  return count >= PENDING_CAP;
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
};

type ListRow = OwnerRow & {
  created_at: Date | string;
  status: "pending" | "approved" | "rejected";
};

export async function listSubmissions(stage: DataStage): Promise<SubmissionCard[]> {
  const rows = await sql<ListRow>(
    `select id, created_at, status, brand, brand_slug, model, repair, repair_slug, price_usd, job_year,
            provider, region, (invoice_mime is not null) as has_invoice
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
      hasInvoice: row.has_invoice === true || row.has_invoice === "t" || row.has_invoice === "true" || row.has_invoice === 1,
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
     set status = $1, reviewed_at = now()
     where id = $2 and status = 'pending' and stage = $3
     returning brand_slug, repair_slug`,
    [decision, id, stage],
  );
  const row = rows[0];
  if (!row) return null;
  return { brandSlug: row.brand_slug, repairSlug: row.repair_slug };
}

export async function invoiceFor(
  id: string,
  stage: DataStage,
): Promise<{ mime: string; bytes: Uint8Array } | null> {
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
  "invoice_mime",
  "invoice_file",
] as const;

function csvCell(value: unknown): string {
  const text = value == null ? "" : String(value);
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
};

export async function submissionCsv(): Promise<string> {
  const rows = await sql<ExportDbRow>(
    `select id, created_at, reviewed_at, status, stage, brand, brand_slug, model, repair, repair_slug,
            price_usd, job_year, provider, region, invoice_mime
     from submissions
     order by created_at asc`,
  );
  const lines = [exportColumns.join(",")];
  for (const row of rows) {
    const invoiceFile = row.invoice_mime ? `${row.id}.${invoiceExtension(row.invoice_mime)}` : "";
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
        row.invoice_mime ?? "",
        invoiceFile,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return `${lines.join("\r\n")}\r\n`;
}

export async function invoiceArchive(): Promise<Uint8Array> {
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

function asBytes(value: unknown): Uint8Array | null {
  if (value instanceof Uint8Array) return value;
  if (typeof value === "string") {
    const hex = value.startsWith("\\x") ? value.slice(2) : null;
    if (hex && /^[0-9a-fA-F]*$/.test(hex) && hex.length % 2 === 0) {
      return Uint8Array.from(Buffer.from(hex, "hex"));
    }
  }
  return null;
}
