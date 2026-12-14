import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { site, siteOrigin } from "@/config";
import { RepairScreen } from "@/components/repair-screen";
import { repairContentBySlug } from "../../../../content/repairs";
import { money } from "@/lib/format";
import { byRepair, indexableRepair, knownRepair, prepared, prices, repairSiblings } from "@/lib/assemble";
import type { PriceQuery } from "@/lib/filters";
import { headlinePrices, percentile, roundStat, statPrice, tierFor } from "@/lib/stats";

const slugPattern = /^[a-z0-9-]{1,80}$/;

export async function generateMetadata({ params }: { params: Promise<{ repair: string }> }): Promise<Metadata> {
  const { repair } = await params;
  const all = await prices();
  const info = knownRepair(repair, all);
  if (!info) return { title: "Repair prices" };
  const rows = headlinePrices(byRepair(all, repair)).rows.map(statPrice).sort((a, b) => a - b);
  const tier = tierFor(rows.length);
  const title = `Tractor ${info.name.toLowerCase()} cost: real prices owners paid`;
  const description = descriptionFor(info.name, rows, tier);
  return {
    title: { absolute: `${title} | ${site.name}` },
    description,
    alternates: { canonical: `/repairs/${repair}` },
    robots: indexableRepair(rows.length, "all") ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { title, description, url: `${siteOrigin}/repairs/${repair}` },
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
  const all = await prices();
  const info = knownRepair(repair, all);
  if (!info) notFound();
  const raw = byRepair(all, repair);
  return (
    <RepairScreen
      crumbs={[{ href: "/", label: "Home" }, { href: "/repairs", label: "Repairs" }, { label: info.name }]}
      title={`Tractor ${info.name.toLowerCase()} cost`}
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

function descriptionFor(name: string, rows: number[], tier: string): string {
  if (tier === "none" || tier === "too-few" || tier === "few" || rows.length === 0) {
    return `Prices for ${name.toLowerCase()}. Each price links to its source.`;
  }
  const low = rows.length >= 10 ? percentile(rows, 0.25) : rows[0] ?? 0;
  const high = rows.length >= 10 ? percentile(rows, 0.75) : rows[rows.length - 1] ?? 0;
  const mid = rows[Math.floor((rows.length - 1) / 2)] ?? 0;
  const label = tier === "early" ? "Early estimate" : "Typical";
  return `${rows.length} prices for ${name.toLowerCase()}. ${label}: ${money(roundStat(mid))}. Most owners paid ${money(roundStat(low))} to ${money(roundStat(high))}. Each price links to its source.`;
}
