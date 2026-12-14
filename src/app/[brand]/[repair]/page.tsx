import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { site, siteOrigin } from "@/config";
import { RepairScreen } from "@/components/repair-screen";
import { brandContentBySlug } from "../../../../content/brands";
import { repairContentBySlug } from "../../../../content/repairs";
import { byBrandRepair, byRepair, indexableRepair, knownRepair, prepared, repairSiblings } from "@/lib/assemble";
import { getAllPrices } from "@/lib/catalog";
import type { PriceQuery } from "@/lib/filters";
import { headlinePrices, statPrice } from "@/lib/stats";
import { costDescription, costTitle, isCatchAllRepair, repairLabel, repairPhrase, seoStats, socialImages } from "@/lib/seo";

const slugPattern = /^[a-z0-9-]{1,80}$/;
const reserved = new Set(["repairs", "check", "add", "methodology", "about", "shops", "admin", "api", "privacy", "brands", "share", "labor-rates", "guides", "data", "repair-or-replace"]);

export async function generateMetadata({ params }: { params: Promise<{ brand: string; repair: string }> }): Promise<Metadata> {
  const { brand, repair } = await params;
  const all = await getAllPrices();
  const info = knownRepair(repair, all);
  const brandName = all.find((price) => price.brandSlug === brand)?.brand ?? brandContentBySlug(brand)?.name;
  if (!info || !brandName || reserved.has(brand)) return { title: "Repair prices" };
  const stats = seoStats(byBrandRepair(all, brand, repair));
  const label = repairLabel(repair, info.name);
  const title = costTitle(`${brandName} ${label}`, stats);
  const description = costDescription(`${brandName} ${repairPhrase(repair, info.name)}`, stats);
  const indexable = indexableRepair(stats.count, "brand") && !isCatchAllRepair(repair);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/${brand}/${repair}` },
    robots: indexable ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { type: "website", siteName: site.name, images: socialImages, title, description, url: `${siteOrigin}/${brand}/${repair}` },
    twitter: { card: "summary_large_image", images: ["/og.png"], title, description },
  };
}

export default async function BrandRepairPage({
  params,
  searchParams,
}: {
  params: Promise<{ brand: string; repair: string }>;
  searchParams: Promise<PriceQuery>;
}) {
  const { brand, repair } = await params;
  const query = await searchParams;
  if (!slugPattern.test(brand) || !slugPattern.test(repair) || reserved.has(brand) || brand === "unknown") notFound();
  const all = await getAllPrices();
  const info = knownRepair(repair, all);
  const sample = all.find((price) => price.brandSlug === brand);
  const brandInfo = brandContentBySlug(brand);
  if (!info || (!sample && !brandInfo)) notFound();
  const brandName = sample?.brand ?? brandInfo?.name ?? brand;
  const raw = byBrandRepair(all, brand, repair);
  const everyone = headlinePrices(byRepair(all, repair)).rows.map(statPrice).sort((a, b) => a - b);
  const own = headlinePrices(raw).rows.length;
  return (
    <RepairScreen
      crumbs={[{ href: "/", label: "Home" }, { href: `/${brand}`, label: brandName }, { label: repairLabel(repair, info.name) }]}
      title={`${brandName} ${repairLabel(repair, info.name)} Cost`}
      repairName={info.name}
      repairSlug={repair}
      brandSlug={brand}
      brandName={brandName}
      prices={prepared(raw, query)}
      content={repairContentBySlug(repair)}
      allBrand={everyone.length >= 5 ? { href: `/repairs/${repair}`, count: everyone.length, low: everyone[0] ?? 0, high: everyone[everyone.length - 1] ?? 0 } : null}
      siblings={repairSiblings(all, repair, brand)}
      query={query}
      checkHref={`/check?repair=${repair}&brand=${brand}`}
      addHref={`/add?repair=${repair}&brand=${brand}`}
      tractorDataUrl={own >= 0 ? brandInfo?.tractorDataUrl ?? "https://www.tractordata.com/" : null}
    />
  );
}
