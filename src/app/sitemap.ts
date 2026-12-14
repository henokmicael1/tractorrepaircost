import type { MetadataRoute } from "next";
import { siteOrigin } from "@/config";
import { getAllPrices } from "@/lib/catalog";
import { repairTypes } from "@/lib/prepared";
import { guides } from "../../content/guides";
import { buildDate, dataLastModified, isCatchAllRepair } from "@/lib/seo";
import { modelPageKeys, sitemapModelKeys } from "@/lib/slugs";
import { headlinePrices } from "@/lib/stats";

/**
 * Every indexable page, with the day it last changed. Data pages use the day the price data last
 * changed in git; static pages use the build day. The date is never "now".
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const all = await getAllPrices();
  const data = dataLastModified();
  const built = buildDate();
  const wholeJob = new Map<string, number>();
  const brandNames = new Map<string, number>();
  const repairCounts = new Map<string, number>();
  for (const price of headlinePrices(all).rows) {
    if (price.brandSlug === "unknown" || isCatchAllRepair(price.repairSlug)) continue;
    const key = `${price.brandSlug}/${price.repairSlug}`;
    wholeJob.set(key, (wholeJob.get(key) ?? 0) + 1);
    brandNames.set(price.brandSlug, (brandNames.get(price.brandSlug) ?? 0) + 1);
    repairCounts.set(price.repairSlug, (repairCounts.get(price.repairSlug) ?? 0) + 1);
  }
  const repairs = repairTypes(all)
    .filter((repair) => (repairCounts.get(repair.slug) ?? 0) >= 3 && !isCatchAllRepair(repair.slug))
    .map((repair) => ({ url: `${siteOrigin}/repairs/${repair.slug}`, lastModified: data }));
  const brands = [...brandNames.entries()].filter(([, count]) => count >= 3).map(([slug]) => ({ url: `${siteOrigin}/${slug}`, lastModified: data }));
  const combos = [...wholeJob.entries()].filter(([, count]) => count >= 3).map(([key]) => ({ url: `${siteOrigin}/${key}`, lastModified: data }));
  const modelBrands = [...new Set([...modelPageKeys(all)].map((key) => key.split("/")[0]))].map((slug) => ({ url: siteOrigin + "/" + slug + "/models", lastModified: data }));
  const modelPages = sitemapModelKeys(all).map((key) => ({ url: `${siteOrigin}/${key}`, lastModified: data }));
  return [
    { url: siteOrigin, lastModified: data },
    { url: `${siteOrigin}/repairs`, lastModified: data },
    { url: `${siteOrigin}/brands`, lastModified: data },
    { url: `${siteOrigin}/methodology`, lastModified: built },
    { url: `${siteOrigin}/about`, lastModified: built },
    { url: `${siteOrigin}/labor-rates`, lastModified: data },
    { url: `${siteOrigin}/data`, lastModified: data },
    { url: `${siteOrigin}/guides`, lastModified: data },
    { url: siteOrigin + "/repair-or-replace", lastModified: data },
    ...guides.filter((guide) => (repairCounts.get(guide.slug) ?? 0) >= 3).map((guide) => ({ url: `${siteOrigin}/guides/${guide.slug}`, lastModified: data })),
    { url: `${siteOrigin}/privacy`, lastModified: built },
    ...repairs,
    ...brands,
    ...combos,
    ...modelBrands,
    ...modelPages,
  ];
}
