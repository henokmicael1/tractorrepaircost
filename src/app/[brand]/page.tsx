import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { site, siteOrigin } from "@/config";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { brandContentBySlug } from "../../../content/brands";
import { repairContent } from "../../../content/repairs";
import { money, pricesWord } from "@/lib/format";
import { getAllPrices } from "@/lib/catalog";
import type { PriceRecord } from "@/lib/normalize";
import { costTitleBrand, fitDescription, isCatchAllRepair, repairLabel, repairPhrase, seoStats, socialImages } from "@/lib/seo";
import { modelSlug } from "@/lib/search";
import { modelSlugPattern } from "@/lib/slugs";
import { headlinePrices, median, roundStat, statPrice, typicalAmount } from "@/lib/stats";
import { monthYear } from "@/lib/present";

const reserved = new Set(["repairs", "check", "add", "methodology", "about", "shops", "admin", "api", "privacy", "brands", "share", "labor-rates"]);

/** Repairs for one brand with five or more whole-job prices, most prices first. */
function repairTops(own: PriceRecord[]) {
  const groups = new Map<string, PriceRecord[]>();
  for (const price of own) {
    if (isCatchAllRepair(price.repairSlug)) continue;
    const list = groups.get(price.repairSlug);
    if (list) list.push(price);
    else groups.set(price.repairSlug, [price]);
  }
  return [...groups.entries()]
    .map(([slug, rows]) => {
      const head = headlinePrices(rows).rows.map(statPrice).sort((a, b) => a - b);
      return { slug, phrase: repairPhrase(slug, rows[0]?.repair ?? slug), count: head.length, median: head.length ? roundStat(median(head)) : 0 };
    })
    .filter((item) => item.count >= 5)
    .sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug));
}

export async function generateMetadata({ params }: { params: Promise<{ brand: string }> }): Promise<Metadata> {
  const { brand } = await params;
  const info = brandContentBySlug(brand);
  const all = await getAllPrices();
  const name = info?.name ?? all.find((price) => price.brandSlug === brand)?.brand;
  if (!name || reserved.has(brand)) return { title: "Page not found" };
  const own = all.filter((price) => price.brandSlug === brand);
  const stats = seoStats(own);
  const title = costTitleBrand(name, stats.count);
  const lead = stats.count === 0 ? `Real prices for ${name} tractor repairs, each with a source link.` : `${stats.count} real prices for ${name} tractor repairs, ${money(stats.low)} to ${money(stats.high)}. `;
  const extras = repairTops(own).slice(0, 4).map((_, index, list) => "Median " + list.slice(0, index + 1).map((item) => `${item.phrase} ${money(item.median)}`).join(", ") + ". ");
  const description = stats.count === 0 ? lead : fitDescription(lead, extras, "Each price links to its source.");
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/${brand}` },
    robots: stats.count >= 3 ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { type: "website", siteName: site.name, images: socialImages, title, description, url: `${siteOrigin}/${brand}` },
    twitter: { card: "summary_large_image", images: ["/og.png"], title, description },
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
  const stats = seoStats(own);
  const newest = [...own].sort((a, b) => (b.year ?? 0) - (a.year ?? 0))[0];
  const bySlug = new Map<string, PriceRecord[]>();
  for (const price of own) {
    const list = bySlug.get(price.repairSlug);
    if (list) list.push(price);
    else bySlug.set(price.repairSlug, [price]);
  }
  const known = new Set(repairContent.map((repair) => repair.slug));
  const rowsFor = (slug: string, fallback: string) => {
    const rows = bySlug.get(slug) ?? [];
    const set = headlinePrices(rows).rows.map(statPrice).sort((a, b) => a - b);
    const typical = typicalAmount(set);
    return { slug, name: repairLabel(slug, fallback), count: set.length, total: rows.length, typical: typical === null ? null : money(typical) };
  };
  const cards = [
    ...repairContent.map((repair) => rowsFor(repair.slug, repair.name)),
    ...[...bySlug.keys()].filter((slug) => !known.has(slug) && !isCatchAllRepair(slug)).map((slug) => rowsFor(slug, bySlug.get(slug)?.[0]?.repair ?? slug)),
  ].sort((a, b) => b.count - a.count || b.total - a.total);
  const top = [...cards].sort((a, b) => b.total - a.total)[0];
  const tops = repairTops(own);
  const modelCounts = new Map<string, { name: string; slug: string; count: number }>();
  for (const price of own) {
    if (!price.model) continue;
    const slug = modelSlug(price.model);
    if (!modelSlugPattern.test(slug)) continue;
    const current = modelCounts.get(slug) ?? { name: price.model, slug, count: 0 };
    current.count += 1;
    modelCounts.set(slug, current);
  }
  const models = [...modelCounts.values()].filter((item) => item.count >= 3).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const linked = cards.filter((card) => card.count >= 3);
  const crumbs = [{ href: "/", label: "Home" }, { label: name }];
  const itemList = linked.length > 0
    ? {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: `${name} tractor repair costs`,
        itemListElement: linked.map((card, index) => ({ "@type": "ListItem", position: index + 1, name: `${name} ${card.name} Cost`, url: `${siteOrigin}/${brand}/${card.slug}` })),
      }
    : null;
  const intro = stats.count === 0
    ? `We do not have whole-job prices for ${name} yet.`
    : `We have ${stats.count} whole-job prices for ${name} tractor repairs across ${cards.filter((card) => card.count > 0).length} types of repair, from ${money(stats.low)} to ${money(stats.high)}.${tops.length ? ` The most reported are ${tops.slice(0, 3).map((item) => `${item.phrase} (${item.count} prices, median ${money(item.median)})`).join(", ")}.` : ""} Every price links to the post or source it came from.`;
  return (
    <div className="shell">
      <Breadcrumbs crumbs={crumbs} extra={itemList ? [itemList] : []} />
      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="font-display text-[28px] leading-[34px] font-extrabold min-[640px]:text-[36px]">{name} Tractor Repair Costs</h1>
        <div className="flex gap-2">
          <Button asChild variant="secondary" size="compact"><Link href={`/check?brand=${brand}`}>Check a quote</Link></Button>
          <Button asChild size="compact"><Link href={`/add?brand=${brand}`}>Add a price</Link></Button>
        </div>
      </div>
      <p className="mt-3 max-w-[70ch] text-[16px] leading-6">{intro}</p>
      <ul className="mt-6 grid gap-3 border-y border-n-200 py-4 sm:grid-cols-3">
        <li><p className="text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">Most-priced repair</p><p className="font-display text-[20px] font-bold">{top ? `${top.name} · ${pricesWord(top.total)}` : "—"}</p></li>
        <li><p className="text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">Most reported</p><p className="font-display text-[20px] font-bold">{top ? `${top.name} · ${pricesWord(top.count)}` : "—"}</p></li>
        <li><p className="text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">Newest price</p><p className="font-display text-[20px] font-bold">{newest ? monthYear(newest.year, newest.month) ?? "—" : "—"}</p></li>
      </ul>
      <h2 className="mt-8 font-display text-[22px] font-bold">{name} repair costs by repair</h2>
      <table className="mt-2 w-full text-left">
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
      {models.length > 0 ? (
        <section className="mt-10">
          <h2 className="font-display text-[22px] font-bold">{name} models with prices</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {models.map((item) => (
              <li key={item.slug}><Link className="inline-flex h-10 items-center rounded-[4px] border border-n-300 px-3 text-[14px] font-semibold text-n-900 no-underline" href={`/${brand}/model/${item.slug}`}>{name} {item.name} · {pricesWord(item.count)}</Link></li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className="mt-10">
        <h2 className="font-display text-[22px] font-bold">Compare with other brands</h2>
        <p className="mt-2 text-[16px] leading-6">See the same repairs for <Link className="font-semibold text-brand-700 underline" href="/brands">every brand</Link>, or <Link className="font-semibold text-brand-700 underline" href="/repairs">browse prices by repair</Link>.</p>
      </section>
    </div>
  );
}
