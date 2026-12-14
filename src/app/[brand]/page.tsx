import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { site } from "@/config";
import { Button } from "@/components/ui/button";
import { brandContentBySlug } from "../../../content/brands";
import { repairContent } from "../../../content/repairs";
import { money, pricesWord } from "@/lib/format";
import { prices } from "@/lib/assemble";
import { headlinePrices, median, roundStat, statPrice } from "@/lib/stats";
import { monthYear } from "@/lib/present";

const reserved = new Set(["repairs", "check", "add", "methodology", "about", "shops", "admin", "api", "privacy", "brands", "share", "labor-rates"]);

export async function generateMetadata({ params }: { params: Promise<{ brand: string }> }): Promise<Metadata> {
  const { brand } = await params;
  const info = brandContentBySlug(brand);
  const all = await prices();
  const name = info?.name ?? all.find((price) => price.brandSlug === brand)?.brand;
  if (!name || reserved.has(brand)) return { title: "Brand" };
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
  const all = await prices();
  const info = brandContentBySlug(brand);
  const sample = all.find((price) => price.brandSlug === brand);
  if (!info && !sample) notFound();
  const name = info?.name ?? sample?.brand ?? brand;
  const own = all.filter((price) => price.brandSlug === brand);
  const head = headlinePrices(own).rows;
  const values = head.map(statPrice).sort((a, b) => a - b);
  const mid = values.length ? median(values) : 0;
  const newest = [...own].sort((a, b) => (b.year ?? 0) - (a.year ?? 0))[0];
  const cards = repairContent.map((repair) => {
    const rows = headlinePrices(own.filter((price) => price.repairSlug === repair.slug)).rows;
    const set = rows.map(statPrice).sort((a, b) => a - b);
    return { ...repair, count: rows.length, typical: rows.length >= 5 ? money(roundStat(set[Math.floor((set.length - 1) / 2)] ?? 0)) : null };
  });
  const ready = cards.filter((repair) => repair.count >= 5);
  const collecting = cards.filter((repair) => repair.count < 5);
  const top = [...cards].sort((a, b) => b.count - a.count)[0];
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
        <li><p className="text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">Median across repairs</p><p className="font-display text-[32px] font-bold tabular-nums">{head.length >= 5 ? money(roundStat(mid)) : "—"}</p></li>
        <li><p className="text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">Most reported</p><p className="font-display text-[20px] font-bold">{top ? `${top.name} · ${pricesWord(top.count)}` : "—"}</p></li>
        <li><p className="text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">Newest price</p><p className="font-display text-[20px] font-bold">{newest ? monthYear(newest.year, newest.month) ?? "—" : "—"}</p></li>
      </ul>
      <p className="mt-6 text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">Repairs with prices ({ready.length})</p>
      <ul className="mt-2 divide-y divide-n-200 border-y border-n-200">
        {ready.map((repair) => (
          <li key={repair.slug}><Link className="flex min-h-14 items-center justify-between no-underline" href={`/${brand}/${repair.slug}`}><span className="font-semibold">{repair.name}</span><span className="text-[14px] tabular-nums">{repair.typical} · {pricesWord(repair.count)}</span></Link></li>
        ))}
      </ul>
      {collecting.length > 0 ? (
        <section className="mt-8">
          <p className="text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">Still collecting ({collecting.length})</p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {collecting.map((repair) => (
              <li key={repair.slug}><Link className="block rounded-[6px] border border-n-200 p-4 no-underline" href={repair.count > 0 ? `/${brand}/${repair.slug}` : `/add?brand=${brand}&repair=${repair.slug}`}><span className="block font-semibold">{repair.name}</span><span className="mt-1 block text-[14px] text-n-600">{repair.count > 0 ? `${pricesWord(repair.count)} · add another` : "Add a price"}</span></Link></li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
