import { modelSlug } from "./search";

/** Brand and repair slugs contain hyphens ("john-deere"); model slugs never do (see modelSlug). */
export const brandSlugPattern = /^[a-z0-9-]{1,80}$/;
export const modelSlugPattern = /^[a-z0-9]{1,40}$/;

/** A model gets its own page only with this many whole-job prices (paid or quoted, not DIY, not parts or labor only). */
export const MODEL_MIN_WHOLE_JOB = 3;

type ModelRow = { brandSlug: string; model: string | null; priceType?: string; provider?: string | null };

function isWholeJob(row: ModelRow): boolean {
  return row.priceType === "total" && row.provider !== "diy";
}

/** The rows behind a model page. Shared by the page and the sitemap so they cannot disagree. */
export function modelPageRows<T extends ModelRow>(rows: T[], brand: string, model: string): T[] {
  if (!brandSlugPattern.test(brand) || !modelSlugPattern.test(model) || brand === "unknown") return [];
  return rows.filter((price) => price.brandSlug === brand && price.model && modelSlug(price.model) === model);
}

/** Whole-job price count per "brand/slug" for every model named in the rows. */
export function modelWholeJobCounts(rows: ModelRow[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const price of rows) {
    if (!price.model || price.brandSlug === "unknown") continue;
    const slug = modelSlug(price.model);
    if (!brandSlugPattern.test(price.brandSlug) || !modelSlugPattern.test(slug)) continue;
    const key = price.brandSlug + "/" + slug;
    counts.set(key, (counts.get(key) ?? 0) + (isWholeJob(price) ? 1 : 0));
  }
  return counts;
}

/** "brand/slug" keys of models that have a page (MODEL_MIN_WHOLE_JOB or more whole-job prices). */
export function modelPageKeys(rows: ModelRow[], minWholeJob = MODEL_MIN_WHOLE_JOB): Set<string> {
  return new Set([...modelWholeJobCounts(rows).entries()].filter(([, count]) => count >= minWholeJob).map(([key]) => key));
}

/** True when this brand and model slug has a page. */
export function hasModelPage(rows: ModelRow[], brand: string, model: string): boolean {
  const own = modelPageRows(rows, brand, model);
  return own.filter(isWholeJob).length >= MODEL_MIN_WHOLE_JOB;
}

/** Link for a price row's model, or null when that model has no page. */
export function modelHref(brandSlug: string, model: string | null | undefined, keys: ReadonlySet<string>): string | null {
  if (!model) return null;
  const slug = modelSlug(model);
  return keys.has(brandSlug + "/" + slug) ? "/" + brandSlug + "/model/" + slug : null;
}

/** Model pages for the sitemap ("brand/model/slug"). Every key resolves to a 200 page. */
export function sitemapModelKeys(rows: ModelRow[], minWholeJob = MODEL_MIN_WHOLE_JOB): string[] {
  return [...modelPageKeys(rows, minWholeJob)].map((key) => key.replace("/", "/model/"));
}
