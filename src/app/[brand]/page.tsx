import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { site } from "@/config";
import { brandContentBySlug } from "../../../content/brands";
import { repairContent } from "../../../content/repairs";
import { money } from "@/lib/format";
import { prices } from "@/lib/assemble";
import { headlinePrices, roundStat, statPrice } from "@/lib/stats";

const reserved = new Set(["repairs", "check", "add", "methodology", "about", "shops", "admin", "api", "privacy", "brands", "share"]);

export async function generateMetadata({ params }: { params: Promise<{ brand: string }> }): Promise<Metadata> {
  const { brand } = await params;
  const info = brandContentBySlug(brand);
  const all = await prices();
  const name = info?.name ?? all.find((price) => price.brandSlug === brand)?.brand;
  if (!name || reserved.has(brand)) return { title: "Brand" };
  const count = headlinePrices(all.filter((price) => price.brandSlug === brand)).rows.length;
  return {
    title: { absolute: `${name} tractor repair costs | ${site.name}` },
    description: `${count} prices for ${name} repairs, each with a source.`,
    alternates: { canonical: `/${brand}` },
    robots: count >= 10 ? { index: true, follow: true } : { index: false, follow: true },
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
  const cards = repairContent.map((repair) => {
    const rows = headlinePrices(all.filter((price) => price.brandSlug === brand && price.repairSlug === repair.slug)).rows;
    const values = rows.map(statPrice).sort((a, b) => a - b);
    return { ...repair, count: rows.length, typical: rows.length >= 5 ? money(roundStat(values[Math.floor((values.length - 1) / 2)] ?? 0)) : null };
  });
  const ready = cards.filter((repair) => repair.count >= 5);
  const collecting = cards.filter((repair) => repair.count < 5);
  const total = headlinePrices(all.filter((price) => price.brandSlug === brand)).rows.length;
  return (
    <div>
      <nav className="text-[16px]"><Link className="text-field underline" href="/">Home</Link> › <span aria-current="page">{name}</span></nav>
      <h1 className="mt-4 font-serif text-[32px] font-bold leading-[38px]">{name} tractor repair costs</h1>
      <p className="mt-3 text-[18px] leading-7">{total} prices across {ready.length} repairs</p>
      <ul className="mt-8 grid gap-3 lg:grid-cols-2">
        {ready.map((repair) => (
          <li key={repair.slug}>
            <Link href={`/${brand}/${repair.slug}`} className="block min-h-[88px] border border-line bg-card p-4 text-ink no-underline">
              <span className="block text-[20px] font-semibold">{repair.name}</span>
              <span className="mt-1 block text-[16px] text-muted">{repair.count} prices · typical {repair.typical}</span>
            </Link>
          </li>
        ))}
      </ul>
      {collecting.length > 0 ? (
        <section className="mt-10">
          <h2 className="font-serif text-[24px] font-semibold">Still collecting</h2>
          <ul className="mt-3 space-y-2">
            {collecting.map((repair) => (
              <li key={repair.slug}>
                <Link className="inline-flex min-h-12 items-center text-field underline" href={repair.count > 0 ? `/${brand}/${repair.slug}` : `/add?brand=${brand}&repair=${repair.slug}`}>
                  {repair.name}: add a price
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <Link href={`/check?brand=${brand}`} className="mt-8 flex min-h-[52px] items-center justify-center rounded-[12px] border-2 border-line-strong text-[18px] font-semibold no-underline sm:inline-flex sm:px-5">Check a quote for a {name}</Link>
      {info ? <p className="mt-6"><a className="text-field underline" href={info.tractorDataUrl} target="_blank" rel="noopener noreferrer">{name} specs on TractorData.com</a></p> : null}
      <p className="mt-4"><Link className="text-field underline" href={`/add?brand=${brand}`}>Add what you paid</Link></p>
    </div>
  );
}
