import { cache } from "react";
import { brandContentBySlug } from "../../content/brands";
import { repairContent, repairContentBySlug } from "../../content/repairs";
import { getAllPrices } from "./catalog";
import { applyFilters, type PriceQuery } from "./filters";
import type { PriceRecord } from "./normalize";
import { headlinePrices, roundStat, statPrice } from "./stats";
import { money } from "./format";

export const prices = cache(getAllPrices);

export function byRepair(rows: PriceRecord[], slug: string): PriceRecord[] {
  return rows.filter((price) => price.repairSlug === slug);
}

export function byBrandRepair(rows: PriceRecord[], brand: string, repair: string): PriceRecord[] {
  return rows.filter((price) => price.brandSlug === brand && price.repairSlug === repair && price.brandSlug !== "unknown");
}

export function knownRepair(slug: string, rows: PriceRecord[]) {
  return repairContentBySlug(slug) ?? (rows.some((price) => price.repairSlug === slug) ? { slug, name: rows.find((price) => price.repairSlug === slug)?.repair ?? slug, aliases: [], shortDescription: "", whatChangesPrice: [], askTheShop: [], faq: [] } : null);
}

export function indexableRepair(count: number, scope: "all" | "brand"): boolean {
  return scope === "all" ? count >= 8 : count >= 5;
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

export function repairSiblings(all: PriceRecord[], repairSlug: string, brandSlug?: string) {
  if (brandSlug) {
    const slugs = new Set(all.filter((price) => price.brandSlug === brandSlug && price.repairSlug !== repairSlug).map((price) => price.repairSlug));
    return [...slugs].slice(0, 6).map((slug) => {
      const group = all.filter((price) => price.brandSlug === brandSlug && price.repairSlug === slug);
      const line = cardLine(group);
      const name = repairContent.find((item) => item.slug === slug)?.name ?? group[0]?.repair ?? slug;
      return { href: `/${brandSlug}/${slug}`, name, count: line.count, typical: line.typical };
    });
  }
  const brands = new Set(all.filter((price) => price.repairSlug === repairSlug && price.brandSlug !== "unknown").map((price) => price.brandSlug));
  return [...brands].slice(0, 6).map((slug) => {
    const group = all.filter((price) => price.brandSlug === slug && price.repairSlug === repairSlug);
    const line = cardLine(group);
    return { href: `/${slug}/${repairSlug}`, name: group[0]?.brand ?? slug, count: line.count, typical: line.typical };
  });
}

export { brandContentBySlug };
