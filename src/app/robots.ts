import type { MetadataRoute } from "next";
import { siteOrigin } from "@/config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/check", "/add", "/api/"] },
    sitemap: `${siteOrigin}/sitemap.xml`,
  };
}
