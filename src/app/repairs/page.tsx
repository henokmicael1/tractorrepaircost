import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/config";
import { RangeBar } from "@/components/range-bar";
import { RepairsFilter } from "@/components/repairs-filter";
import { repairContent } from "../../../content/repairs";
import { money, pricesWord } from "@/lib/format";
import { prices } from "@/lib/assemble";
import { importedPrices } from "@/lib/catalog";
import { siteFacts } from "@/lib/facts";
import { recordEvent } from "@/lib/events";
import { prepared, type RepairIndexRow } from "@/lib/prepared";
import { rankSearch } from "@/lib/search";
import { headlinePrices, median, percentile, roundStat, statPrice } from "@/lib/stats";
import type { PriceRecord } from "@/lib/normalize";

export const metadata: Metadata = {
  title: { absolute: `Tractor repair costs | ${site.name}` },
  description: "All tractor repairs we have prices for, each with a source link.",
  alternates: { canonical: "/repairs" },
};

export default async function RepairsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const query = q.trim();
  const all = await prices();
  const seedOnly = all === importedPrices();
  const facts = seedOnly ? prepared.facts : siteFacts(all);
  const cards = seedOnly ? prepared.repairs : liveRepairIndex(all);
  const items = prepared.search;
  const ranked = query ? rankSearch(query, items) : [];
  const repairHrefs = new Set(ranked.filter((item) => item.kind === "repair").map((item) => item.href));
  const matched = query ? cards.filter((repair) => repairHrefs.has(`/repairs/${repair.slug}`)) : cards;
  if (query) await recordEvent({ name: "search", query, found: ranked.length > 0 });
  const ready = matched.filter((repair) => repair.count >= 5);
  const collecting = matched.filter((repair) => repair.count < 5);
  const brands = ranked.filter((item) => item.kind === "brand");
  const models = ranked.filter((item) => item.kind === "model");
  return (
    <div className="shell">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="font-display text-[28px] leading-[34px] font-extrabold min-[640px]:text-[36px] min-[640px]:leading-[42px]">{query ? `Results for “${query}”` : "Tractor repair costs"}</h1>
        <RepairsFilter initial={query} />
      </div>
      <p className="mt-2 text-[14px] text-n-600">{facts.priceLabel} across {facts.repairs} repairs</p>
      {query && ranked.length === 0 ? (
        <div className="mt-8 max-w-[560px]">
          <h2 className="font-display text-[22px] font-bold">No match for “{query}”</h2>
          <ul className="mt-4 divide-y divide-n-200 border-y border-n-200">
            {cards.filter((repair) => repair.count >= 8).slice(0, 3).map((repair) => (
              <li key={repair.slug}><Link className="flex h-14 items-center font-semibold text-n-900 no-underline" href={`/repairs/${repair.slug}`}>{repair.name}</Link></li>
            ))}
          </ul>
          <Link className="mt-4 inline-flex h-12 items-center bg-brand-700 px-5 text-[15px] font-semibold text-white no-underline" href="/add">Add this repair</Link>
        </div>
      ) : null}
      {models.length > 0 ? <LinkRow items={models.map((item) => ({ href: item.href, label: item.label }))} /> : null}
      {brands.length > 0 ? <LinkRow items={brands.map((item) => ({ href: item.href, label: item.label }))} /> : null}
      <Section title="Repairs with prices" count={ready.length} rows={ready} />
      <Section title="Still collecting" count={collecting.length} rows={collecting} muted />
    </div>
  );
}

function liveRepairIndex(all: PriceRecord[]): RepairIndexRow[] {
  return repairContent.map((repair) => {
    const rows = headlinePrices(all.filter((price) => price.repairSlug === repair.slug)).rows;
    const values = rows.map(statPrice).sort((a, b) => a - b);
    const mid = values.length ? median(values) : 0;
    return {
      slug: repair.slug,
      name: repair.name,
      count: rows.length,
      low: values[0] ?? 0,
      high: values[values.length - 1] ?? 0,
      p25: values.length ? percentile(values, 0.25) : 0,
      p75: values.length ? percentile(values, 0.75) : 0,
      mid,
      typical: rows.length >= 5 ? money(roundStat(mid)) : null,
      band: rows.length >= 10 ? `${money(roundStat(percentile(values, 0.25)))}–${money(roundStat(percentile(values, 0.75)))}` : null,
    };
  });
}

function LinkRow({ items }: { items: { href: string; label: string }[] }) {
  return (
    <ul className="mt-6 grid gap-2 sm:grid-cols-2">
      {items.map((item) => <li key={item.href}><Link className="flex h-12 items-center rounded-[4px] border border-n-200 px-3 font-semibold no-underline" href={item.href}>{item.label}</Link></li>)}
    </ul>
  );
}

function Section({ title, count, rows, muted = false }: { title: string; count: number; rows: { slug: string; name: string; count: number; typical: string | null; band: string | null; low: number; high: number; p25: number; p75: number; mid: number }[]; muted?: boolean }) {
  if (rows.length === 0) return null;
  return (
    <section className="mt-8">
      <p className="text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">{title} ({count})</p>
      <div className="mt-2 hidden md:block">
        <table className="w-full text-left">
          <thead>
            <tr className="h-10 text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">
              <th>Repair</th><th>Typical</th><th className="hidden min-[1024px]:table-cell">Middle half</th><th>Range</th><th className="text-right">Prices</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.slug} className="h-14 border-t border-n-200">
                <td><Link className="inline-flex min-h-11 items-center font-semibold no-underline" href={row.count > 0 ? `/repairs/${row.slug}` : `/add?repair=${row.slug}`}>{row.name}</Link></td>
                <td className="font-display text-[20px] font-bold tabular-nums">{row.typical ?? "—"}</td>
                <td className="hidden text-[14px] tabular-nums min-[1024px]:table-cell">{row.band ?? "—"}</td>
                <td>{row.count >= 5 ? <RangeBar min={row.low} max={row.high} p25={row.p25} p75={row.p75} median={row.mid} compact band={row.count >= 10} /> : <span className="text-n-500">—</span>}</td>
                <td className="text-right">{muted ? <Link className="text-[14px] font-semibold text-brand-700 no-underline" href={`/add?repair=${row.slug}`}>Add a price</Link> : row.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="divide-y divide-n-200 border-y border-n-200 md:hidden">
        {rows.map((row) => (
          <li key={row.slug}><Link className="flex min-h-14 items-center justify-between no-underline" href={row.count > 0 ? `/repairs/${row.slug}` : `/add?repair=${row.slug}`}><span className="font-semibold">{row.name}</span><span className="text-[14px] text-n-600">{row.typical ? `${row.typical} · ${pricesWord(row.count)}` : "Add a price"}</span></Link></li>
        ))}
      </ul>
    </section>
  );
}
