import { cache } from "react";
import rawPrices from "@/data/prices.json";
import { minPrices } from "@/config";
import { groupPages, type RepairGroup } from "./groups";
import { sql } from "./db";
import { safeHttp } from "./format";
import { readPriceType, type PriceKind, type PriceRecord, type Provider } from "./normalize";
import { headlinePrices, summarize, type Summary } from "./stats";
import { approvedOwnerPrices, purgeUnreviewedPhotos } from "./submissions";
import { requestStage } from "./stage";

export type { RepairGroup } from "./groups";
export { groupPath } from "./groups";

function isPriceRecord(value: unknown): value is PriceRecord {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Partial<PriceRecord>;
  return (
    typeof row.id === "string" &&
    typeof row.brand === "string" &&
    typeof row.brandSlug === "string" &&
    typeof row.repair === "string" &&
    typeof row.repairSlug === "string" &&
    typeof row.price === "number" &&
    (row.sourceUrl === null || typeof row.sourceUrl === "string")
  );
}

export function importedPrices(): PriceRecord[] {
  const rows = (rawPrices as { prices?: unknown }).prices;
  if (!Array.isArray(rows)) return [];
  return rows.filter(isPriceRecord).map((row) => ({ ...row, sourceUrl: safeHttp(row.sourceUrl) }));
}

type SeedRow = {
  id: string;
  brand: string;
  brand_slug: string;
  repair: string;
  repair_slug: string;
  model: string | null;
  price_usd: number | string;
  price_high: number | string | null;
  price_type: string;
  kind: string;
  provider: string | null;
  job_year: number | string | null;
  job_month: number | string | null;
  region: string | null;
  source_name: string;
  source_url: string | null;
  verified: number | string | boolean | null;
};

function num(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Seed rows live in D1 after the remote import. An empty table falls back to the bundled file. Owner submissions are never read from here. */
async function seedFromDatabase(): Promise<PriceRecord[] | null> {
  try {
    const rows = await sql<SeedRow>(
      "select id, brand, brand_slug, repair, repair_slug, model, price_usd, price_high, price_type, kind, provider, job_year, job_month, region, source_name, source_url, verified from seed_prices",
    );
    if (rows.length === 0) return null;
    return rows.map((row) => ({
      id: row.id,
      brand: row.brand,
      brandSlug: row.brand_slug,
      repair: row.repair,
      repairSlug: row.repair_slug,
      model: row.model,
      price: Number(row.price_usd),
      priceHigh: num(row.price_high),
      priceType: readPriceType(row.price_type),
      kind: (row.kind === "paid" || row.kind === "quoted" ? row.kind : "unclear") as PriceKind,
      provider: (row.provider === "dealer" || row.provider === "independent" || row.provider === "diy" ? row.provider : null) as Provider | null,
      year: num(row.job_year),
      month: num(row.job_month),
      region: row.region,
      sourceName: row.source_name,
      sourceUrl: safeHttp(row.source_url),
      verified: row.verified === true || row.verified === 1 || row.verified === "1",
      origin: "forum" as const,
    }));
  } catch {
    return null;
  }
}

export const getAllPrices = cache(async (): Promise<PriceRecord[]> => {
  const stage = await requestStage();
  let owned: PriceRecord[] = [];
  try {
    await purgeUnreviewedPhotos();
    owned = await approvedOwnerPrices(stage);
  } catch (error) {
    console.error("approved prices could not be read");
    if (process.env.NODE_ENV !== "production") console.error(error);
  }
  const seeded = await seedFromDatabase();
  return [...(seeded ?? importedPrices()), ...owned];
});

export const getPublishedGroups = cache(async (): Promise<RepairGroup[]> => {
  return groupPages(await getAllPrices(), minPrices());
});

export async function getRepairGroup(brandSlug: string, repairSlug: string): Promise<RepairGroup | null> {
  if (brandSlug === "unknown" || brandSlug === "all") return null;
  const group = (await getPublishedGroups()).find(
    (item) => item.scope === "brand" && item.brandSlug === brandSlug && item.repairSlug === repairSlug,
  );
  return group ?? null;
}

export async function getAllBrandsGroup(repairSlug: string): Promise<RepairGroup | null> {
  const group = (await getPublishedGroups()).find((item) => item.scope === "all" && item.repairSlug === repairSlug);
  return group ?? null;
}

export function cardSummary(prices: PriceRecord[]): Summary {
  return summarize(headlinePrices(prices).rows);
}

export function matchesQuery(group: RepairGroup, query: string): boolean {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = `${group.brand} ${group.repair} ${group.brandSlug} ${group.repairSlug}`.toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}
