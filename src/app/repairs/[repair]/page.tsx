import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteOrigin } from "@/config";
import { RepairView } from "@/components/repair-view";
import { getAllBrandsGroup } from "@/lib/catalog";
import { money, pricesWord } from "@/lib/format";
import { headlinePrices, summarize } from "@/lib/stats";

const slugPattern = /^[a-z0-9-]{1,60}$/;

export async function generateMetadata({ params }: { params: Promise<{ repair: string }> }): Promise<Metadata> {
  const { repair } = await params;
  const group = slugPattern.test(repair) ? await getAllBrandsGroup(repair) : null;
  if (!group) return { title: "Repair prices" };
  const summary = summarize(headlinePrices(group.prices).rows);
  const title = `${group.repair} cost: real prices owners paid`;
  const description = `${pricesWord(summary.count)} for ${group.repair.toLowerCase()}, all brands. Typical price ${money(summary.median)}.`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/repairs/${group.repairSlug}` },
    openGraph: { title, description, url: `${siteOrigin}/repairs/${group.repairSlug}` },
  };
}

export default async function AllBrandsRepairPage({ params }: { params: Promise<{ repair: string }> }) {
  const { repair } = await params;
  if (!slugPattern.test(repair)) notFound();
  const group = await getAllBrandsGroup(repair);
  if (!group) notFound();
  return <RepairView group={group} />;
}
