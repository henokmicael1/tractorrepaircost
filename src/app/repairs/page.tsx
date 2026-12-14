import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/config";
import { SearchCombobox } from "@/components/search-combobox";
import { brandContent } from "../../../content/brands";
import { repairContent } from "../../../content/repairs";
import { money } from "@/lib/format";
import { prices } from "@/lib/assemble";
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
  }).filter((repair) => !query || `${repair.name} ${repair.aliases.join(" ")}`.toLowerCase().includes(query));
  const brands = brandContent.filter((brand) => !query || brand.name.toLowerCase().includes(query));
  const ready = cards.filter((repair) => repair.count >= 8);
  const collecting = cards.filter((repair) => repair.count < 8);
  const items = [
    ...repairContent.map((repair) => ({ kind: "repair" as const, label: repair.name, href: `/repairs/${repair.slug}`, aliases: repair.aliases })),
    ...brandContent.map((brand) => ({ kind: "brand" as const, label: brand.name, href: `/${brand.slug}`, aliases: [] })),
  ];
  return (
    <div>
      <h1 className="font-serif text-[32px] font-bold leading-[38px]">{query ? `Results for “${q.trim()}”` : "Tractor repair costs"}</h1>
      <div className="mt-6 max-w-xl"><SearchCombobox items={items} /></div>
      {query && cards.length === 0 && brands.length === 0 ? (
        <p className="mt-8 text-[18px] leading-7">
          No match. <a className="text-field underline" href="mailto:privacy@tractorrepaircost.com?subject=Looking%20for%20a%20repair">Tell us what you are looking for</a>
        </p>
      ) : null}
      {query && brands.length > 0 ? (
        <ul className="mt-8 grid gap-3 sm:grid-cols-2">
          {brands.map((brand) => (
            <li key={brand.slug}><Link className="block min-h-[88px] border border-line bg-card p-4 text-ink no-underline" href={`/${brand.slug}`}>{brand.name}</Link></li>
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
      <h2 className="font-serif text-[24px] font-semibold">{title}</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <li key={item.slug}>
            <Link href={`/repairs/${item.slug}`} className="block min-h-[88px] border border-line bg-card p-4 text-ink no-underline">
              <span className="block text-[20px] font-semibold">{item.name}</span>
              <span className="mt-1 block text-[16px] text-muted">{item.count >= 5 && item.typical ? `${item.count} prices · typical ${item.typical}` : "Collecting prices"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
