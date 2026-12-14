import type { Metadata } from "next";
import Link from "next/link";
import { BlueprintTractor, RepairGlyph } from "@/components/glyphs";
import { HomeQuote } from "@/components/home-quote";
import { HeroSearch } from "@/components/hero-search";
import { RangeBar } from "@/components/range-bar";
import { brandContent } from "../../content/brands";
import { repairContent } from "../../content/repairs";
import { site } from "@/config";
import { getAllPrices } from "@/lib/catalog";
import { siteFacts } from "@/lib/facts";
import { money } from "@/lib/format";
import { modelSearchItems, type SearchItem } from "@/lib/search";
import type { PriceRecord } from "@/lib/normalize";
import { headlinePrices, median, percentile, roundStat, statPrice } from "@/lib/stats";

export const metadata: Metadata = {
  title: { absolute: `Tractor repair costs: real prices owners paid | ${site.name}` },
  description: "See what tractor owners paid for clutch, hydraulic, injector and other repairs, each with a source link. Then check if your shop quote is in the usual range.",
  alternates: { canonical: "/" },
};

const chips = [
  { href: "/kubota/clutch-replacement", label: "Kubota clutch" },
  { href: "/repairs/hydraulic-cylinder-reseal", label: "Hydraulic cylinder reseal" },
  { href: "/repairs/hydrostatic-transmission", label: "Hydrostatic transmission" },
  { href: "/repairs/injectors", label: "Injectors" },
];

export default async function HomePage() {
  const all = await getAllPrices();
  const facts = siteFacts(all);
  const items: SearchItem[] = [
    ...repairContent.map((repair) => ({ kind: "repair" as const, label: repair.name, href: `/repairs/${repair.slug}`, aliases: repair.aliases })),
    ...brandContent.map((brand) => ({ kind: "brand" as const, label: brand.name, href: `/${brand.slug}`, aliases: brand.aliases ?? [brand.slug] })),
    ...modelSearchItems(all),
  ];
  const popular = popularRows(all);
  const brands = brandContent
    .map((brand) => ({ ...brand, count: headlinePrices(all.filter((price) => price.brandSlug === brand.slug)).rows.length }))
    .filter((brand) => brand.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return (
    <div>
      <section className="relative overflow-hidden bg-ink text-white">
        <BlueprintTractor />
        <div className="relative mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 sm:py-16">
          <p className="text-[12px] font-semibold tracking-[0.06em] text-[var(--on-ink)] uppercase">Independent repair price ledger</p>
          <h1 className="mt-3 max-w-[16ch] font-display text-[34px] leading-[38px] font-extrabold tracking-[-0.02em] sm:text-[48px] sm:leading-[52px]">What should that tractor repair cost?</h1>
          <p className="mt-4 max-w-[42ch] text-[18px] leading-7 text-[var(--on-ink)]">Real prices from owners and public forums. Every price links to its source.</p>
          <HeroSearch items={items} />
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            {chips.map((chip) => (
              <Link key={chip.href} href={chip.href} className="inline-flex h-11 shrink-0 items-center rounded-[4px] border border-white/50 px-3 text-[14px] font-semibold whitespace-nowrap text-white no-underline">
                {chip.label}
              </Link>
            ))}
          </div>
          <p className="mt-6 text-[14px] text-[var(--on-ink)]">Independent. Not affiliated with or endorsed by any tractor maker.</p>
        </div>
      </section>
      <section className="border-b border-n-200 bg-white">
        <ul className="mx-auto flex w-full max-w-[1200px] flex-wrap gap-x-6 gap-y-2 px-4 py-4 text-[15px] font-semibold sm:h-16 sm:items-center sm:px-6">
          <li className="tabular-nums">{facts.priceLabel}</li>
          <li>{facts.brands} brands</li>
          <li>Every price has a source link</li>
          <li>No sign-up needed</li>
        </ul>
      </section>
      <section className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 sm:py-16">
        <div className="flex items-end justify-between gap-3">
          <h2 className="font-display text-[22px] font-bold sm:text-[24px]">Popular repairs</h2>
          <Link className="text-[14px] font-semibold text-brand-700 no-underline hover:underline" href="/repairs">See all repairs</Link>
        </div>
        <div className="mt-4 hidden md:block">
          <table className="w-full text-left">
            <thead>
              <tr className="h-10 text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">
                <th>Repair</th><th>Typical</th><th>Middle half</th><th>Range</th><th className="text-right">Prices</th>
              </tr>
            </thead>
            <tbody>
              {popular.map((row) => (
                <tr key={row.href} className="h-14 border-t border-n-200">
                  <td><Link className="inline-flex items-center gap-2 font-semibold text-n-900 no-underline" href={row.href}><RepairGlyph slug={row.slug} size={32} />{row.name}</Link></td>
                  <td className="font-display text-[20px] font-bold tabular-nums">{row.typical}</td>
                  <td className="text-[14px] tabular-nums">{row.band}</td>
                  <td><RangeBar min={row.low} max={row.high} p25={row.p25} p75={row.p75} median={row.mid} compact band={row.count >= 10} /></td>
                  <td className="text-right tabular-nums">{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="mt-4 divide-y divide-n-200 border-y border-n-200 md:hidden">
          {popular.map((row) => (
            <li key={row.href}><Link className="flex min-h-14 items-center justify-between gap-3 py-2 text-n-900 no-underline" href={row.href}><span className="font-semibold">{row.name}</span><span className="text-[14px] tabular-nums">{row.typical} · {row.count}</span></Link></li>
          ))}
        </ul>
      </section>
      <section className="bg-n-50">
        <div className="mx-auto grid w-full max-w-[1200px] gap-8 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-[22px] font-bold sm:text-[24px]">Check a shop quote</h2>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-[16px] leading-6">
              <li>Pick the repair and the brand.</li>
              <li>Enter the amount on the quote.</li>
              <li>See if it sits below, within, or above what owners paid.</li>
            </ol>
          </div>
          <HomeQuote repairs={repairContent.map((item) => ({ value: item.slug, label: item.name }))} brands={brandContent.map((item) => ({ value: item.slug, label: item.name }))} />
        </div>
      </section>
      <section className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 sm:py-16">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-[22px] font-bold sm:text-[24px]">Browse by brand</h2>
          <Link className="text-[14px] font-semibold text-brand-700 no-underline hover:underline" href="/brands">All brands</Link>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {brands.map((brand) => (
            <li key={brand.slug}><Link href={`/${brand.slug}`} className="flex h-12 items-center justify-between rounded-[4px] border border-n-200 bg-n-100 px-3 text-n-900 no-underline"><span className="font-display font-extrabold tracking-[0.04em] uppercase">{brand.name}</span><span className="text-[14px] text-n-600 tabular-nums">{brand.count}</span></Link></li>
          ))}
        </ul>
      </section>
      <section className="bg-ink text-white">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col items-start justify-between gap-4 px-4 py-10 sm:flex-row sm:items-center sm:px-6">
          <p className="font-display text-[22px] font-bold">Paid for a repair lately? Help the next owner. Anonymous, about a minute.</p>
          <Link href="/add" className="inline-flex h-12 items-center bg-brand-700 px-5 text-[15px] font-semibold text-white no-underline">Add what you paid</Link>
        </div>
      </section>
    </div>
  );
}

function popularRows(all: PriceRecord[]) {
  const groups = new Map<string, PriceRecord[]>();
  for (const price of all) {
    if (price.brandSlug === "unknown") continue;
    const key = `${price.brandSlug}/${price.repairSlug}`;
    groups.set(key, [...(groups.get(key) ?? []), price]);
  }
  return [...groups.entries()]
    .map(([key, rows]) => {
      const head = headlinePrices(rows).rows;
      const values = head.map(statPrice).sort((a, b) => a - b);
      const mid = values.length ? median(values) : 0;
      return {
        href: `/${key}`,
        slug: rows[0]?.repairSlug ?? "",
        name: `${rows[0]?.brand ?? ""} ${rows[0]?.repair.toLowerCase() ?? ""}`.trim(),
        count: head.length,
        low: values[0] ?? 0,
        high: values[values.length - 1] ?? 0,
        p25: values.length ? percentile(values, 0.25) : 0,
        p75: values.length ? percentile(values, 0.75) : 0,
        mid,
        typical: head.length >= 5 ? money(roundStat(mid)) : "—",
        band: head.length >= 10 ? `${money(roundStat(percentile(values, 0.25)))}–${money(roundStat(percentile(values, 0.75)))}` : "—",
      };
    })
    .filter((row) => row.count >= 5)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
}
