import type { Metadata } from "next";
import Link from "next/link";
import { site, siteOrigin } from "@/config";
import { HeroListCard, LandingHero, StatsStrip, TableKey } from "@/components/landing-hero";
import { repairsTakeaway } from "@/lib/takeaways";
import { money } from "@/lib/format";
import { roundStat } from "@/lib/stats";
import { RepairsFilter } from "@/components/repairs-filter";
import { pricesWord } from "@/lib/format";
import { CountEvent } from "@/components/count-event";
import { prepared } from "@/lib/prepared";
import { repairLabel, socialImages } from "@/lib/seo";
import { rankSearch } from "@/lib/search";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ q?: string }> }): Promise<Metadata> {
  const { q = "" } = await searchParams;
  const title = `Tractor Repair Costs by Type: ${prepared.facts.prices} Real Prices | ${site.name}`;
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
  const takeaway = repairsTakeaway(cards.map((repair) => ({ name: repair.name, count: repair.count, typical: repair.count >= 5 ? roundStat(repair.mid) : null })));
  const brandChips = prepared.brands.slice(0, 6).map((brand) => ({ href: "/" + brand.slug, label: brand.name }));
  return (
    <div>
      <LandingHero
        crumbs={[{ href: "/", label: "Home" }, { label: "Repairs" }]}
        crumbExtra={[{ "@context": "https://schema.org", "@type": "ItemList", name: "Tractor repair costs by repair type", itemListElement: cards.filter((repair) => repair.count >= 3).map((repair, index) => ({ "@type": "ListItem", position: index + 1, name: "Tractor " + repairLabel(repair.slug, repair.name) + " Cost", url: siteOrigin + "/repairs/" + repair.slug })) }]}
        eyebrow="All brands · real repair prices"
        title={query ? "Results for “" + query + "”" : "Tractor repair costs"}
        answer={query ? undefined : takeaway?.main}
        sub={query ? undefined : (takeaway?.extra ? takeaway.extra + " " : "") + facts.priceLabel + " across " + facts.repairs + " repairs."}
        asideDesktopOnly
        aside={query ? undefined : <HeroListCard title="Most-priced repairs (typical price)" rows={[...ready].sort((x, y) => y.count - x.count).slice(0, 6).map((row) => ({ href: "/repairs/" + row.slug, label: row.name, note: pricesWord(row.count), value: row.typical }))} footer="Typical = the middle price. Half paid more, half paid less." />}
        chipsLabel="Or pick your brand"
        chips={brandChips}
      >
        <RepairsFilter initial={query} />
      </LandingHero>
      {query ? null : (
        <StatsStrip items={[
          { value: String(facts.prices), label: "Repair prices" },
          { value: String(facts.brands), label: "Tractor brands" },
          { label: "Every price links to its source", icon: "link" },
          { label: "How we collect prices", icon: "check", href: "/methodology" },
        ]} />
      )}
      <div className="shell after-hero">
      {query ? <CountEvent name="search" query={query} found={ranked.length > 0} /> : null}
      {query && ranked.length === 0 ? (
        <div className="max-w-[560px]">
          <h2 className="font-display text-[22px] font-bold">No match for “{query}”</h2>
          <p className="mt-1 text-[15px] text-n-600">Try one of the most priced repairs, or tell us about yours.</p>
          <ul className="mt-4 divide-y divide-n-200 border-y border-n-200">
            {cards.filter((repair) => repair.count >= 8).slice(0, 3).map((repair) => (
              <li key={repair.slug}><Link className="flex h-14 items-center font-semibold text-n-900 no-underline" href={"/repairs/" + repair.slug}>{repair.name}</Link></li>
            ))}
          </ul>
          <Link className="mt-4 inline-flex h-12 items-center bg-brand-700 px-5 text-[15px] font-semibold text-white no-underline" href="/add">Add this repair</Link>
        </div>
      ) : null}
      {models.length > 0 ? <LinkRow items={models.map((item) => ({ href: item.href, label: item.label }))} /> : null}
      {brands.length > 0 ? <LinkRow items={brands.map((item) => ({ href: item.href, label: item.label }))} /> : null}
      <Section title="Repairs with prices" count={ready.length} rows={ready} withKey />
      <Section title="Still collecting" count={collecting.length} rows={collecting} muted />
      <p className="mt-8 text-[15px] text-n-600">Prices are whole jobs (parts and labor) that owners shared in public posts or sent us, each linked to its source. <Link className="font-semibold text-brand-700 underline" href="/data">Download them all</Link> or read <Link className="font-semibold text-brand-700 underline" href="/methodology">how we check them</Link>. Typical prices are rounded.</p>
      </div>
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

function Section({ title, count, rows, muted = false, withKey = false }: { title: string; count: number; rows: { slug: string; name: string; count: number; typical: string | null; band: string | null; low: number; high: number; p25: number; p75: number; mid: number }[]; muted?: boolean; withKey?: boolean }) {
  if (rows.length === 0) return null;
  const span = (row: { low: number; high: number; count: number }) => (row.count === 0 ? null : row.low === row.high ? money(row.low) : money(row.low) + "–" + money(row.high));
  return (
    <section className={withKey ? "" : "mt-10"}>
      <h2 className="font-display text-[22px] font-bold sm:text-[24px]">{title} ({count})</h2>
      {withKey ? <TableKey><strong>Typical</strong> is the middle price: half of owners paid more, half paid less. <strong>Most paid between</strong> is where the middle half of prices fall (shown once a repair has 10 prices). All brands together; tap a repair to see each price and its source.</TableKey> : <p className="mt-1 text-[15px] text-n-600">Fewer than 5 prices so far, so no typical price yet. Paid for one? Adding it helps the next owner.</p>}
      <div className="mt-3 hidden md:block">
        <table className="w-full text-left">
          <thead>
            <tr className="h-10 border-b border-n-300 text-[13px] font-semibold text-n-600">
              <th className="pr-4">Repair</th><th>Typical price</th><th>Most paid between</th><th>Lowest to highest</th><th className="text-right">Prices</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.slug} className="h-14 border-b border-n-200 hover:bg-n-50">
                <td className="pr-4"><Link className="inline-flex min-h-11 items-center font-semibold text-n-900 no-underline hover:underline" href={row.count > 0 ? "/repairs/" + row.slug : "/add?repair=" + row.slug}>{row.name}</Link></td>
                <td className="font-display text-[20px] font-bold tabular-nums">{row.typical ?? "-"}</td>
                <td className="tabular-nums">{row.band ?? "-"}</td>
                <td className="text-[15px] text-n-600 tabular-nums">{span(row) ?? "-"}</td>
                <td className="text-right">{muted ? <Link className="text-[14px] font-semibold text-brand-700 no-underline" href={"/add?repair=" + row.slug}>{row.count > 0 ? pricesWord(row.count) + " · add yours" : "Add a price"}</Link> : row.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="mt-3 divide-y divide-n-200 border-y border-n-200 md:hidden">
        {rows.map((row) => (
          <li key={row.slug}>
            <Link className="flex min-h-16 items-center justify-between gap-3 py-2 text-n-900 no-underline" href={row.count > 0 ? "/repairs/" + row.slug : "/add?repair=" + row.slug}>
              <span className="min-w-0"><span className="block font-semibold">{row.name}</span><span className="block text-[14px] text-n-600">{row.count === 0 ? "No prices yet · add yours" : (row.band ? "Most paid " + row.band : span(row)) + " · " + pricesWord(row.count)}</span></span>
              {row.typical ? <span className="shrink-0 text-right"><span className="block font-display text-[20px] font-bold tabular-nums">{row.typical}</span><span className="block text-[12px] text-n-600">typical</span></span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
