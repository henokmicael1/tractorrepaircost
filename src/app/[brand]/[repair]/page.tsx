import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { site, siteOrigin } from "@/config";
import { RepairScreen } from "@/components/repair-screen";
import { brandContentBySlug } from "../../../../content/brands";
import { repairContentBySlug } from "../../../../content/repairs";
import { money } from "@/lib/format";
import { byBrandRepair, byRepair, indexableRepair, knownRepair, prepared, prices, repairSiblings } from "@/lib/assemble";
import type { PriceQuery } from "@/lib/filters";
import { headlinePrices, percentile, roundStat, statPrice, tierFor } from "@/lib/stats";

const slugPattern = /^[a-z0-9-]{1,80}$/;
const reserved = new Set(["repairs", "check", "add", "methodology", "about", "shops", "admin", "api", "privacy", "brands", "share"]);

export async function generateMetadata({ params }: { params: Promise<{ brand: string; repair: string }> }): Promise<Metadata> {
  const { brand, repair } = await params;
  const all = await prices();
  const info = knownRepair(repair, all);
  const brandName = all.find((price) => price.brandSlug === brand)?.brand ?? brandContentBySlug(brand)?.name;
  if (!info || !brandName || reserved.has(brand)) return { title: "Repair prices" };
  const rows = headlinePrices(byBrandRepair(all, brand, repair)).rows.map(statPrice).sort((a, b) => a - b);
  const tier = tierFor(rows.length);
  const title = `${brandName} ${info.name.toLowerCase()} cost: real prices owners paid`;
  const description = rows.length < 5 || tier === "few" || tier === "too-few" || tier === "none"
    ? `Prices for a ${brandName} ${info.name.toLowerCase()}. Each price links to its source.`
    : `${rows.length} prices for a ${brandName} ${info.name.toLowerCase()}. ${tier === "early" ? "Early estimate" : "Typical"}: ${money(roundStat(rows[Math.floor((rows.length - 1) / 2)] ?? 0))}. Most owners paid ${money(roundStat(rows.length >= 10 ? percentile(rows, 0.25) : rows[0] ?? 0))} to ${money(roundStat(rows.length >= 10 ? percentile(rows, 0.75) : rows[rows.length - 1] ?? 0))}. Each price links to its source.`;
  return {
    title: { absolute: `${title} | ${site.name}` },
    description,
    alternates: { canonical: `/${brand}/${repair}` },
    robots: indexableRepair(rows.length, "brand") ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { title, description, url: `${siteOrigin}/${brand}/${repair}` },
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
  const all = await prices();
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
