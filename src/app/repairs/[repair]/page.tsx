import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { site, siteOrigin } from "@/config";
import { RepairScreen } from "@/components/repair-screen";
import { repairContentBySlug } from "../../../../content/repairs";
import { byRepair, indexableRepair, knownRepair, prepared, repairSiblings } from "@/lib/assemble";
import { getAllPrices } from "@/lib/catalog";
import type { PriceQuery } from "@/lib/filters";
import { headlinePrices, statPrice, tierFor } from "@/lib/stats";
import { priceMeta } from "@/lib/seo";

const slugPattern = /^[a-z0-9-]{1,80}$/;

export async function generateMetadata({ params }: { params: Promise<{ repair: string }> }): Promise<Metadata> {
  const { repair } = await params;
  const all = await getAllPrices();
  const info = knownRepair(repair, all);
  if (!info) return { title: "Repair prices" };
  const rows = headlinePrices(byRepair(all, repair)).rows.map(statPrice).sort((a, b) => a - b);
  const tier = tierFor(rows.length);
  const meta = priceMeta(`Tractor ${info.name.toLowerCase()}`, rows, tier);
  return {
    title: { absolute: `${meta.title} | ${site.name}` },
    description: meta.description,
    alternates: { canonical: `/repairs/${repair}` },
    robots: indexableRepair(rows.length, "all") ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { title: meta.title, description: meta.description, url: `${siteOrigin}/repairs/${repair}` },
    twitter: { card: "summary_large_image", title: meta.title, description: meta.description },
  };
}

export default async function AllRepairPage({
  params,
  searchParams,
}: {
  params: Promise<{ repair: string }>;
  searchParams: Promise<PriceQuery>;
}) {
  const { repair } = await params;
  const query = await searchParams;
  if (!slugPattern.test(repair)) notFound();
  const all = await getAllPrices();
  const info = knownRepair(repair, all);
  if (!info) notFound();
  const raw = byRepair(all, repair);
  return (
    <RepairScreen
      crumbs={[{ href: "/", label: "Home" }, { href: "/repairs", label: "Repairs" }, { label: info.name }]}
      title={`${info.name} cost`}
      repairName={info.name}
      repairSlug={repair}
      prices={prepared(raw, query)}
      content={repairContentBySlug(repair)}
      allBrand={null}
      siblings={repairSiblings(all, repair)}
      query={query}
      checkHref={`/check?repair=${repair}`}
      addHref={`/add?repair=${repair}`}
      tractorDataUrl={null}
    />
  );
}

