import rawPrices from "@/data/prices.json";
import { minPrices } from "@/config";
import { groupPages, type RepairGroup } from "./groups";
import { safeHttp } from "./format";
import type { PriceRecord } from "./normalize";
import { headlinePrices, summarize, type Summary } from "./stats";
import { approvedOwnerPrices } from "./submissions";
import { requestStage } from "./stage";
import { modelPageKeys } from "./slugs";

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

function loadBundled(): PriceRecord[] {
  const rows = (rawPrices as { prices?: unknown }).prices;
  if (!Array.isArray(rows)) return [];
  return rows.filter(isPriceRecord).map((row) => ({ ...row, sourceUrl: safeHttp(row.sourceUrl) }));
}

/** Plain data, built once when the isolate starts. Not a Promise. */
const bundledPrices: PriceRecord[] = loadBundled();
/** "brand/slug" keys of models with their own page, from the bundled prices. Used to link price rows. */
let modelPagesMemo: ReadonlySet<string> | null = null;
export function bundledModelPages(): ReadonlySet<string> {
  modelPagesMemo ??= modelPageKeys(bundledPrices);
  return modelPagesMemo;
}
const ownerHold = globalThis as unknown as { __trcOwners?: { at: number; rows: PriceRecord[] } };

export function importedPrices(): PriceRecord[] {
  return bundledPrices;
}

export async function getAllPrices(): Promise<PriceRecord[]> {
  const held = ownerHold.__trcOwners;
  if (held && Date.now() - held.at < 300_000) {
    return held.rows.length === 0 ? bundledPrices : bundledPrices.concat(held.rows);
  }
  const stage = await requestStage();
  try {
    const owned = await approvedOwnerPrices(stage);
    ownerHold.__trcOwners = { at: Date.now(), rows: owned };
    if (owned.length === 0) return bundledPrices;
    return bundledPrices.concat(owned);
  } catch (error) {
    console.error("approved prices could not be read");
    if (process.env.NODE_ENV !== "production") console.error(error);
    return bundledPrices;
  }
}

export async function getPublishedGroups(): Promise<RepairGroup[]> {
  return groupPages(await getAllPrices(), minPrices());
}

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
