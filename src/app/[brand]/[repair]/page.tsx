import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteOrigin } from "@/config";
import { RepairView } from "@/components/repair-view";
import { getRepairGroup } from "@/lib/catalog";
import { money, pricesWord } from "@/lib/format";
import { headlinePrices, summarize } from "@/lib/stats";

const slugPattern = /^[a-z0-9-]{1,60}$/;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ brand: string; repair: string }>;
}): Promise<Metadata> {
  const { brand, repair } = await params;
  const group = slugPattern.test(brand) && slugPattern.test(repair) ? await getRepairGroup(brand, repair) : null;
  if (!group) return { title: "Repair prices" };
  const summary = summarize(headlinePrices(group.prices).rows);
  const title = `${group.brand} ${group.repair.toLowerCase()} cost: real prices owners paid`;
  const description = `${pricesWord(group.prices.length)} for a ${group.brand} ${group.repair.toLowerCase()}. Typical price ${money(summary.median)}.`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/${group.brandSlug}/${group.repairSlug}` },
    openGraph: { title, description, url: `${siteOrigin}/${group.brandSlug}/${group.repairSlug}` },
  };
}

export default async function RepairPage({ params }: { params: Promise<{ brand: string; repair: string }> }) {
  const { brand, repair } = await params;
  if (!slugPattern.test(brand) || !slugPattern.test(repair)) notFound();
  const group = await getRepairGroup(brand, repair);
  if (!group) notFound();
  return <RepairView group={group} />;
}
