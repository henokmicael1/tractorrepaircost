import { cache } from "react";
import rawPrices from "@/data/prices.json";
import { minPrices } from "@/config";
import { groupPages, type RepairGroup } from "./groups";
import type { PriceRecord } from "./normalize";
import { safeHttp } from "./format";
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
  return [...importedPrices(), ...owned];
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
