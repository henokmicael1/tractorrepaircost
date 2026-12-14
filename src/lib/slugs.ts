import { modelSlug } from "./search";

/** Brand and repair slugs contain hyphens ("john-deere"); model slugs never do (see modelSlug). */
export const brandSlugPattern = /^[a-z0-9-]{1,80}$/;
export const modelSlugPattern = /^[a-z0-9]{1,40}$/;

type ModelRow = { brandSlug: string; model: string | null };

/** The rows behind a model page. Shared by the page and the sitemap so they cannot disagree. */
export function modelPageRows<T extends ModelRow>(rows: T[], brand: string, model: string): T[] {
  if (!brandSlugPattern.test(brand) || !modelSlugPattern.test(model) || brand === "unknown") return [];
  return rows.filter((price) => price.brandSlug === brand && price.model && modelSlug(price.model) === model);
}

/** Model pages that are indexable (3 or more prices) and belong in the sitemap. Every key resolves to a 200 page. */
export function sitemapModelKeys(rows: ModelRow[], minPrices = 3): string[] {
  const counts = new Map<string, number>();
  for (const price of rows) {
    if (!price.model || price.brandSlug === "unknown") continue;
    const slug = modelSlug(price.model);
    if (!brandSlugPattern.test(price.brandSlug) || !modelSlugPattern.test(slug)) continue;
    const key = price.brandSlug + "/model/" + slug;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()].filter(([, count]) => count >= minPrices).map(([key]) => key);
}
