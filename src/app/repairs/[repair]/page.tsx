import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { site, siteOrigin } from "@/config";
import { RepairScreen } from "@/components/repair-screen";
import { repairContentBySlug } from "../../../../content/repairs";
import { byRepair, indexableRepair, knownRepair, prepared, repairSiblings } from "@/lib/assemble";
import { getAllPrices } from "@/lib/catalog";
import type { PriceQuery } from "@/lib/filters";

import { costDescription, costTitle, isCatchAllRepair, repairLabel, repairPhrase, seoStats, socialImages } from "@/lib/seo";

const slugPattern = /^[a-z0-9-]{1,80}$/;

export async function generateMetadata({ params }: { params: Promise<{ repair: string }> }): Promise<Metadata> {
  const { repair } = await params;
  const all = await getAllPrices();
  const info = knownRepair(repair, all);
  if (!info) return { title: "Repair prices" };
  const stats = seoStats(byRepair(all, repair));
  const title = costTitle(`Tractor ${repairLabel(repair, info.name)}`, stats);
  const description = costDescription(`tractor ${repairPhrase(repair, info.name)}`, stats);
  const indexable = indexableRepair(stats.count, "all") && !isCatchAllRepair(repair);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/repairs/${repair}` },
    robots: indexable ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { type: "website", siteName: site.name, images: socialImages, title, description, url: `${siteOrigin}/repairs/${repair}` },
    twitter: { card: "summary_large_image", images: ["/og.png"], title, description },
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
      crumbs={[{ href: "/", label: "Home" }, { href: "/repairs", label: "Repairs" }, { label: repairLabel(repair, info.name) }]}
      title={`Tractor ${repairLabel(repair, info.name)} Cost`}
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

