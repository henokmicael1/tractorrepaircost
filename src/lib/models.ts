import type { PriceRecord } from "./normalize";
import { modelSlug } from "./search";
import { modelPageKeys, modelPageRows } from "./slugs";
import { headlinePrices, statPrice } from "./stats";

export type ModelSummary = {
  slug: string;
  model: string;
  href: string;
  rows: number;
  whole: number;
  low: number;
  high: number;
  repairs: number;
  yearMin: number | null;
  yearMax: number | null;
};

/** One brand's models that have a page, most whole-job prices first. Every number comes from the rows. */
export function brandModels(all: PriceRecord[], brand: string): ModelSummary[] {
  const keys = modelPageKeys(all);
  const names = new Map<string, string>();
  for (const price of all) {
    if (price.brandSlug !== brand || !price.model) continue;
    const slug = modelSlug(price.model);
    if (keys.has(brand + "/" + slug) && !names.has(slug)) names.set(slug, price.model);
  }
  return [...names.entries()]
    .map(([slug, model]) => {
      const rows = modelPageRows(all, brand, slug);
      const head = headlinePrices(rows).rows;
      const values = head.map(statPrice).sort((a, b) => a - b);
      const years = rows.map((row) => row.year).filter((year): year is number => typeof year === "number");
      return {
        slug,
        model,
        href: "/" + brand + "/model/" + slug,
        rows: rows.length,
        whole: head.length,
        low: values[0] ?? 0,
        high: values[values.length - 1] ?? 0,
        repairs: new Set(rows.map((row) => row.repairSlug)).size,
        yearMin: years.length ? Math.min(...years) : null,
        yearMax: years.length ? Math.max(...years) : null,
      };
    })
    .sort((a, b) => b.whole - a.whole || b.rows - a.rows || a.model.localeCompare(b.model));
}

export function yearSpan(min: number | null, max: number | null): string | null {
  if (min === null || max === null) return null;
  return min === max ? String(min) : min + "–" + max;
}
