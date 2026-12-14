import type { MetadataRoute } from "next";
import { siteOrigin } from "@/config";
import { brandContent } from "../../content/brands";
import { repairContent } from "../../content/repairs";
import { importedPrices } from "@/lib/catalog";
import { modelSlug } from "@/lib/search";
import { headlinePrices } from "@/lib/stats";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const all = importedPrices();
  const now = new Date();
  const repairs = repairContent
    .filter((repair) => headlinePrices(all.filter((price) => price.repairSlug === repair.slug)).rows.length >= 3)
    .map((repair) => ({ url: `${siteOrigin}/repairs/${repair.slug}`, lastModified: now }));
  const brands = brandContent
    .filter((brand) => headlinePrices(all.filter((price) => price.brandSlug === brand.slug)).rows.length >= 3)
    .map((brand) => ({ url: `${siteOrigin}/${brand.slug}`, lastModified: now }));
  const combos: MetadataRoute.Sitemap = [];
  const seen = new Set<string>();
  for (const price of all) {
    if (price.brandSlug === "unknown") continue;
    const key = `${price.brandSlug}/${price.repairSlug}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const count = headlinePrices(all.filter((row) => row.brandSlug === price.brandSlug && row.repairSlug === price.repairSlug)).rows.length;
    if (count >= 3) combos.push({ url: `${siteOrigin}/${key}`, lastModified: now });
  }
  const models = new Map<string, number>();
  for (const price of all) {
    if (!price.model || price.brandSlug === "unknown") continue;
    const key = `${price.brandSlug}/model/${modelSlug(price.model)}`;
    models.set(key, (models.get(key) ?? 0) + 1);
  }
  const modelPages = [...models.entries()]
    .filter(([, count]) => count >= 3)
    .map(([key]) => ({ url: `${siteOrigin}/${key}`, lastModified: now }));
  return [
    { url: siteOrigin, lastModified: now },
    { url: `${siteOrigin}/repairs`, lastModified: now },
    { url: `${siteOrigin}/brands`, lastModified: now },
    { url: `${siteOrigin}/methodology`, lastModified: now },
    { url: `${siteOrigin}/about`, lastModified: now },
    { url: `${siteOrigin}/privacy`, lastModified: now },
    { url: `${siteOrigin}/labor-rates`, lastModified: now },
    ...repairs,
    ...brands,
    ...combos,
    ...modelPages,
  ];
}
