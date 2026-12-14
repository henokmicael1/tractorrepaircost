import type { MetadataRoute } from "next";
import { siteOrigin } from "@/config";
import { getPublishedGroups } from "@/lib/catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const groups = await getPublishedGroups();
  const now = new Date();
  return [
    { url: siteOrigin, lastModified: now },
    { url: `${siteOrigin}/check`, lastModified: now },
    { url: `${siteOrigin}/share`, lastModified: now },
    ...groups.map((group) => ({
      url: `${siteOrigin}/${group.brandSlug}/${group.repairSlug}`,
      lastModified: now,
    })),
  ];
}
