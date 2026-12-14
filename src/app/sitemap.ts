import type { MetadataRoute } from "next";
import { siteOrigin } from "@/config";
import { brandContent } from "../../content/brands";
import { repairContent } from "../../content/repairs";
import { prices } from "@/lib/assemble";
import { headlinePrices } from "@/lib/stats";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const all = await prices();
  const now = new Date();
  const repairs = repairContent
    .filter((repair) => headlinePrices(all.filter((price) => price.repairSlug === repair.slug)).rows.length >= 8)
    .map((repair) => ({ url: `${siteOrigin}/repairs/${repair.slug}`, lastModified: now }));
  const brands = brandContent
    .filter((brand) => headlinePrices(all.filter((price) => price.brandSlug === brand.slug)).rows.length >= 10)
    .map((brand) => ({ url: `${siteOrigin}/${brand.slug}`, lastModified: now }));
  const combos: MetadataRoute.Sitemap = [];
  const seen = new Set<string>();
  for (const price of all) {
    if (price.brandSlug === "unknown") continue;
    const key = `${price.brandSlug}/${price.repairSlug}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const count = headlinePrices(all.filter((row) => row.brandSlug === price.brandSlug && row.repairSlug === price.repairSlug)).rows.length;
    if (count >= 5) combos.push({ url: `${siteOrigin}/${key}`, lastModified: now });
  }
  return [
    { url: siteOrigin, lastModified: now },
    { url: `${siteOrigin}/repairs`, lastModified: now },
    { url: `${siteOrigin}/brands`, lastModified: now },
    { url: `${siteOrigin}/methodology`, lastModified: now },
    { url: `${siteOrigin}/about`, lastModified: now },
    { url: `${siteOrigin}/privacy`, lastModified: now },
    ...repairs,
    ...brands,
    ...combos,
  ];
}
