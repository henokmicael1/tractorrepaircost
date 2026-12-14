import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { site } from "@/config";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { brandContentBySlug } from "../../../content/brands";
import { repairContent } from "../../../content/repairs";
import { money, pricesWord } from "@/lib/format";
import { getAllPrices } from "@/lib/catalog";
import { headlinePrices, statPrice, typicalAmount } from "@/lib/stats";
import { monthYear } from "@/lib/present";

const reserved = new Set(["repairs", "check", "add", "methodology", "about", "shops", "admin", "api", "privacy", "brands", "share", "labor-rates"]);

export async function generateMetadata({ params }: { params: Promise<{ brand: string }> }): Promise<Metadata> {
  const { brand } = await params;
  const info = brandContentBySlug(brand);
  const all = await getAllPrices();
  const name = info?.name ?? all.find((price) => price.brandSlug === brand)?.brand;
  if (!name || reserved.has(brand)) return { title: "Page not found" };
  const count = headlinePrices(all.filter((price) => price.brandSlug === brand)).rows.length;
  return {
    title: { absolute: `${name} tractor repair costs | ${site.name}` },
    description: `${pricesWord(count)} for ${name} repairs, each with a source.`,
    alternates: { canonical: `/${brand}` },
    robots: count >= 3 ? { index: true, follow: true } : { index: false, follow: true },
  };
}

export default async function BrandPage({ params }: { params: Promise<{ brand: string }> }) {
  const { brand } = await params;
  if (reserved.has(brand) || brand === "unknown") notFound();
  const all = await getAllPrices();
  const info = brandContentBySlug(brand);
  const sample = all.find((price) => price.brandSlug === brand);
  if (!info && !sample) notFound();
  const name = info?.name ?? sample?.brand ?? brand;
  const own = all.filter((price) => price.brandSlug === brand);
  const head = headlinePrices(own).rows;
  const newest = [...own].sort((a, b) => (b.year ?? 0) - (a.year ?? 0))[0];
  const cards = repairContent.map((repair) => {
    const rows = headlinePrices(own.filter((price) => price.repairSlug === repair.slug)).rows;
    const set = rows.map(statPrice).sort((a, b) => a - b);
    const typical = typicalAmount(set);
    return { ...repair, count: rows.length, total: own.filter((price) => price.repairSlug === repair.slug).length, typical: typical === null ? null : money(typical) };
  });
  const top = [...cards].sort((a, b) => b.total - a.total)[0];
  return (
    <div className="shell">
      <nav className="flex items-center gap-1 text-[14px] text-n-600"><Link className="no-underline hover:underline" href="/">Home</Link><ChevronRight className="size-3.5" aria-hidden /><span>{name}</span></nav>
      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="font-display text-[28px] leading-[34px] font-extrabold min-[640px]:text-[36px]">{name} tractor repair costs</h1>
        <div className="flex gap-2">
          <Button asChild variant="secondary" size="compact"><Link href={`/check?brand=${brand}`}>Check a quote</Link></Button>
          <Button asChild size="compact"><Link href={`/add?brand=${brand}`}>Add a price</Link></Button>
        </div>
      </div>
      <ul className="mt-6 grid gap-3 border-y border-n-200 py-4 sm:grid-cols-3">
        <li><p className="text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">Most-priced repair</p><p className="font-display text-[20px] font-bold">{top ? `${top.name} · ${pricesWord(top.total)}` : "—"}</p></li>
        <li><p className="text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">Most reported</p><p className="font-display text-[20px] font-bold">{top ? `${top.name} · ${pricesWord(top.count)}` : "—"}</p></li>
        <li><p className="text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">Newest price</p><p className="font-display text-[20px] font-bold">{newest ? monthYear(newest.year, newest.month) ?? "—" : "—"}</p></li>
      </ul>
      <table className="mt-6 w-full text-left">
        <thead>
          <tr className="h-10 text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">
            <th>Repair</th><th>Typical</th><th className="text-right">Prices</th><th className="text-right">Status</th>
          </tr>
        </thead>
        <tbody>
          {cards.map((repair) => (
            <tr key={repair.slug} className="h-14 border-t border-n-200">
              <td><Link className="inline-flex min-h-11 items-center font-semibold no-underline" href={repair.count > 0 ? `/${brand}/${repair.slug}` : `/add?brand=${brand}&repair=${repair.slug}`}>{repair.name}</Link></td>
              <td className="font-display text-[20px] font-bold tabular-nums">{repair.count >= 5 && repair.typical ? repair.typical : "—"}</td>
              <td className="text-right tabular-nums">{repair.count > 0 ? pricesWord(repair.count) : "—"}</td>
              <td className="text-right">{repair.count < 5 ? <Badge tone="thin">Collecting</Badge> : null}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
