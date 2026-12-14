import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { site, siteOrigin } from "@/config";
import { RepairScreen } from "@/components/repair-screen";
import { brandContentBySlug } from "../../../../content/brands";
import { repairContentBySlug } from "../../../../content/repairs";
import { byBrandRepair, byRepair, indexableRepair, knownRepair, prepared, repairSiblings } from "@/lib/assemble";
import { getAllPrices } from "@/lib/catalog";
import type { PriceQuery } from "@/lib/filters";
import { headlinePrices, statPrice, tierFor } from "@/lib/stats";
import { priceMeta } from "@/lib/seo";

const slugPattern = /^[a-z0-9-]{1,80}$/;
const reserved = new Set(["repairs", "check", "add", "methodology", "about", "shops", "admin", "api", "privacy", "brands", "share", "labor-rates"]);

export async function generateMetadata({ params }: { params: Promise<{ brand: string; repair: string }> }): Promise<Metadata> {
  const { brand, repair } = await params;
  const all = await getAllPrices();
  const info = knownRepair(repair, all);
  const brandName = all.find((price) => price.brandSlug === brand)?.brand ?? brandContentBySlug(brand)?.name;
  if (!info || !brandName || reserved.has(brand)) return { title: "Repair prices" };
  const rows = headlinePrices(byBrandRepair(all, brand, repair)).rows.map(statPrice).sort((a, b) => a - b);
  const tier = tierFor(rows.length);
  const meta = priceMeta(`${brandName} ${info.name.toLowerCase()}`, rows, tier);
  return {
    title: { absolute: `${meta.title} | ${site.name}` },
    description: meta.description,
    alternates: { canonical: `/${brand}/${repair}` },
    robots: indexableRepair(rows.length, "brand") ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { title: meta.title, description: meta.description, url: `${siteOrigin}/${brand}/${repair}` },
    twitter: { card: "summary_large_image", title: meta.title, description: meta.description },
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
      crumbs={[{ href: "/", label: "Home" }, { href: `/${brand}`, label: brandName }, { label: info.name }]}
      title={`${brandName} ${info.name.toLowerCase()} cost`}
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
