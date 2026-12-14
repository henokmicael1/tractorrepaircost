import { brandContentBySlug } from "../../content/brands";
import { repairContent, repairContentBySlug } from "../../content/repairs";
import { getAllPrices } from "./catalog";
import { applyFilters, type PriceQuery } from "./filters";
import type { PriceRecord } from "./normalize";
import { headlinePrices, roundStat, statPrice } from "./stats";
import { money } from "./format";
import { repairLabel } from "./seo";

export const prices = getAllPrices;

export function byRepair(rows: PriceRecord[], slug: string): PriceRecord[] {
  return rows.filter((price) => price.repairSlug === slug);
}

export function byBrandRepair(rows: PriceRecord[], brand: string, repair: string): PriceRecord[] {
  return rows.filter((price) => price.brandSlug === brand && price.repairSlug === repair && price.brandSlug !== "unknown");
}

export function knownRepair(slug: string, rows: PriceRecord[]) {
  return repairContentBySlug(slug) ?? (rows.some((price) => price.repairSlug === slug) ? { slug, name: rows.find((price) => price.repairSlug === slug)?.repair ?? slug, aliases: [], shortDescription: "", whatChangesPrice: [], askTheShop: [], faq: [] } : null);
}

export function indexableRepair(count: number, _scope: "all" | "brand"): boolean {
  return count >= 3;
}

export function cardLine(rows: PriceRecord[]): { count: number; typical: string | null } {
  const head = headlinePrices(rows).rows;
  if (head.length < 5) return { count: head.length, typical: null };
  const values = head.map(statPrice).sort((a, b) => a - b);
  const mid = values[Math.floor((values.length - 1) / 2)] ?? 0;
  return { count: head.length, typical: money(roundStat(mid)) };
}

export function prepared(rows: PriceRecord[], query: PriceQuery): PriceRecord[] {
  return applyFilters(rows, query);
}

/** Links to sibling price pages. Only pages that are indexable (3+ whole-job prices) are listed, most prices first. */
export function repairSiblings(all: PriceRecord[], repairSlug: string, brandSlug?: string) {
  const groups = new Map<string, PriceRecord[]>();
  for (const price of all) {
    if (price.brandSlug === "unknown") continue;
    if (brandSlug ? price.brandSlug !== brandSlug || price.repairSlug === repairSlug : price.repairSlug !== repairSlug) continue;
    const key = brandSlug ? price.repairSlug : price.brandSlug;
    const list = groups.get(key);
    if (list) list.push(price);
    else groups.set(key, [price]);
  }
  return [...groups.entries()]
    .map(([slug, group]) => {
      const line = cardLine(group);
      const first = group[0];
      const name = brandSlug ? repairLabel(slug, repairContent.find((item) => item.slug === slug)?.name ?? first?.repair ?? slug) : first?.brand ?? slug;
      return { href: brandSlug ? `/${brandSlug}/${slug}` : `/${slug}/${repairSlug}`, name, count: line.count, typical: line.typical, slug };
    })
    .filter((item) => item.count >= 3 && item.slug !== "other")
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 12)
    .map(({ slug: _slug, ...rest }) => rest);
}

export { brandContentBySlug };
