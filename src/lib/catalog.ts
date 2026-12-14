import { cache } from "react";
import rawPrices from "@/data/prices.json";
import { minPrices } from "@/config";
import type { PriceRecord } from "./normalize";
import { headlinePrices, summarize, type Summary } from "./stats";
import { approvedOwnerPrices } from "./submissions";
import { requestStage } from "./stage";

export type RepairGroup = {
  brand: string;
  brandSlug: string;
  repair: string;
  repairSlug: string;
  prices: PriceRecord[];
};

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
  return rows.filter(isPriceRecord);
}

export const getAllPrices = cache(async (): Promise<PriceRecord[]> => {
  const stage = await requestStage();
  let owned: PriceRecord[] = [];
  try {
    owned = await approvedOwnerPrices(stage);
  } catch (error) {
    console.error("approved prices could not be read");
    if (process.env.NODE_ENV !== "production") console.error(error);
  }
  return [...importedPrices(), ...owned];
});

export function groupPrices(prices: PriceRecord[]): RepairGroup[] {
  const map = new Map<string, RepairGroup>();
  for (const price of prices) {
    const key = `${price.brandSlug}/${price.repairSlug}`;
    const existing = map.get(key);
    if (existing) {
      existing.prices.push(price);
      continue;
    }
    map.set(key, {
      brand: price.brand,
      brandSlug: price.brandSlug,
      repair: price.repair,
      repairSlug: price.repairSlug,
      prices: [price],
    });
  }
  for (const group of map.values()) {
    group.prices.sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || b.price - a.price);
  }
  return [...map.values()].sort(
    (a, b) => b.prices.length - a.prices.length || a.brand.localeCompare(b.brand) || a.repair.localeCompare(b.repair),
  );
}

export function publishedGroups(groups: RepairGroup[], minimum = minPrices()): RepairGroup[] {
  return groups.filter((group) => group.prices.length >= minimum);
}

export const getPublishedGroups = cache(async (): Promise<RepairGroup[]> => {
  return publishedGroups(groupPrices(await getAllPrices()));
});

export async function getRepairGroup(brandSlug: string, repairSlug: string): Promise<RepairGroup | null> {
  const group = groupPrices(await getAllPrices()).find(
    (item) => item.brandSlug === brandSlug && item.repairSlug === repairSlug,
  );
  if (!group || group.prices.length < minPrices()) return null;
  return group;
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
