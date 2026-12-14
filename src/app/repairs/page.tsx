import type { Metadata } from "next";
import Link from "next/link";
import { site, siteOrigin } from "@/config";
import { RangeBar } from "@/components/range-bar";
import { RepairsFilter } from "@/components/repairs-filter";
import { pricesWord } from "@/lib/format";
import { CountEvent } from "@/components/count-event";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { prepared } from "@/lib/prepared";
import { repairLabel, socialImages } from "@/lib/seo";
import { rankSearch } from "@/lib/search";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ q?: string }> }): Promise<Metadata> {
  const { q = "" } = await searchParams;
  const title = `Tractor Repair Costs by Repair Type: ${prepared.facts.prices} Real Prices | ${site.name}`;
  const description = `Prices owners paid for ${prepared.facts.repairs} kinds of tractor repair, from clutch replacement to hydrostatic transmission and injectors. Every price links to its source.`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/repairs" },
    robots: q.trim() ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: { type: "website", siteName: site.name, images: socialImages, title, description, url: `${siteOrigin}/repairs` },
    twitter: { card: "summary_large_image", images: ["/og.png"], title, description },
  };
}

export default async function RepairsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const query = q.trim();
  const facts = prepared.facts;
  const cards = prepared.repairs;
  const items = prepared.search;
  const ranked = query ? rankSearch(query, items) : [];
  const repairHrefs = new Set(ranked.filter((item) => item.kind === "repair").map((item) => item.href));
  const matched = query ? cards.filter((repair) => repairHrefs.has(`/repairs/${repair.slug}`)) : cards;
  const ready = matched.filter((repair) => repair.count >= 5);
  const collecting = matched.filter((repair) => repair.count < 5);
  const brands = ranked.filter((item) => item.kind === "brand");
  const models = ranked.filter((item) => item.kind === "model");
  return (
    <div className="shell">
      <Breadcrumbs
        crumbs={[{ href: "/", label: "Home" }, { label: "Repairs" }]}
        extra={[{ "@context": "https://schema.org", "@type": "ItemList", name: "Tractor repair costs by repair type", itemListElement: cards.filter((repair) => repair.count >= 3).map((repair, index) => ({ "@type": "ListItem", position: index + 1, name: `Tractor ${repairLabel(repair.slug, repair.name)} Cost`, url: `${siteOrigin}/repairs/${repair.slug}` })) }]}
      />
      {query ? <CountEvent name="search" query={query} found={ranked.length > 0} /> : null}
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
