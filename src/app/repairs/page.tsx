import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/config";
import { SearchCombobox } from "@/components/search-combobox";
import { brandContent } from "../../../content/brands";
import { repairContent } from "../../../content/repairs";
import { money } from "@/lib/format";
import { prices } from "@/lib/assemble";
import { recordEvent } from "@/lib/events";
import { modelSearchItems, rankSearch } from "@/lib/search";
import { headlinePrices, roundStat, statPrice } from "@/lib/stats";

export const metadata: Metadata = {
  title: { absolute: `Tractor repair costs | ${site.name}` },
  description: "All tractor repairs we have prices for, each with a source link.",
  alternates: { canonical: "/repairs" },
};

export default async function RepairsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const query = q.trim().toLowerCase();
  const all = await prices();
  const cards = repairContent.map((repair) => {
    const rows = headlinePrices(all.filter((price) => price.repairSlug === repair.slug)).rows;
    const values = rows.map(statPrice).sort((a, b) => a - b);
    const mid = values[Math.floor((values.length - 1) / 2)] ?? 0;
    return { ...repair, count: rows.length, typical: rows.length >= 5 ? money(roundStat(mid)) : null };
  });
  const items = [
    ...repairContent.map((repair) => ({ kind: "repair" as const, label: repair.name, href: `/repairs/${repair.slug}`, aliases: repair.aliases })),
    ...brandContent.map((brand) => ({ kind: "brand" as const, label: brand.name, href: `/${brand.slug}`, aliases: brand.aliases ?? [] })),
    ...modelSearchItems(all),
  ];
  const ranked = query ? rankSearch(query, items) : [];
  const repairHrefs = new Set(ranked.filter((item) => item.kind === "repair").map((item) => item.href));
  const matchedCards = query ? cards.filter((repair) => repairHrefs.has(`/repairs/${repair.slug}`)) : cards;
  const brands = query ? ranked.filter((item) => item.kind === "brand") : [];
  const models = query ? ranked.filter((item) => item.kind === "model") : [];
  if (query) await recordEvent({ name: "search", query, found: ranked.length > 0 });
  const ready = matchedCards.filter((repair) => repair.count >= 8);
  const collecting = matchedCards.filter((repair) => repair.count < 8);
  return (
    <div>
      <h1 className="font-display text-[32px] font-bold leading-[38px]">{query ? `Results for “${q.trim()}”` : "Tractor repair costs"}</h1>
      <div className="mt-6 max-w-xl"><SearchCombobox items={items} /></div>
      {query && ranked.length === 0 ? (
        <div className="panel mt-8 p-5">
          <p className="text-[18px] leading-7">No match for “{q.trim()}”. These pages are the closest we have.</p>
          <ul className="mt-4 space-y-2">
            {cards.filter((repair) => repair.count >= 8).slice(0, 3).map((repair) => (
              <li key={repair.slug}><Link className="text-field underline" href={`/repairs/${repair.slug}`}>{repair.name}</Link></li>
            ))}
          </ul>
          <p className="mt-4"><Link className="inline-flex min-h-12 items-center font-semibold text-field underline" href="/add">Tell us what you paid</Link></p>
        </div>
      ) : null}
      {models.length > 0 ? (
        <ul className="mt-8 grid gap-3 sm:grid-cols-2">
          {models.map((model) => (
            <li key={model.href}><Link className="tile block min-h-[88px] p-4 text-ink no-underline" href={model.href}>{model.label}</Link></li>
          ))}
        </ul>
      ) : null}
      {query && brands.length > 0 ? (
        <ul className="mt-8 grid gap-3 sm:grid-cols-2">
          {brands.map((brand) => (
            <li key={brand.href}><Link className="tile block min-h-[88px] p-4 text-ink no-underline" href={brand.href}>{brand.label}</Link></li>
          ))}
        </ul>
      ) : null}
      <Group title={query ? "Repairs" : "Ready"} items={ready} />
      <Group title="Still collecting" items={collecting} />
    </div>
  );
}

function Group({ title, items }: { title: string; items: { slug: string; name: string; count: number; typical: string | null }[] }) {
  if (items.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="font-display text-[24px] font-semibold">{title}</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <li key={item.slug}>
            <Link href={`/repairs/${item.slug}`} className="tile block min-h-[88px] p-4 text-ink no-underline">
              <span className="block text-[20px] font-semibold">{item.name}</span>
              <span className="mt-1 block text-[16px] text-muted">{item.count >= 5 && item.typical ? `${item.count} prices · typical ${item.typical}` : "Collecting prices"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
