import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { site, siteOrigin } from "@/config";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PriceList } from "@/components/price-list";
import { brandContentBySlug } from "../../../../../content/brands";
import { money } from "@/lib/format";
import { pricesWord } from "@/lib/format";
import { getAllPrices } from "@/lib/catalog";
import { modelSlug } from "@/lib/search";
import { dataLastModified, isCatchAllRepair, priceDataset, repairLabel, repairPhrase, seoStats, socialImages } from "@/lib/seo";
import { modelPageRows, modelSlugPattern } from "@/lib/slugs";
import { headlinePrices, roundStat, statPrice } from "@/lib/stats";

function repairNames(rows: { repairSlug: string; repair: string }[]): string[] {
  const seen = new Map<string, string>();
  for (const row of rows) if (!seen.has(row.repairSlug) && !isCatchAllRepair(row.repairSlug)) seen.set(row.repairSlug, repairPhrase(row.repairSlug, row.repair));
  return [...seen.values()];
}

function joinList(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
}

export async function generateMetadata({ params }: { params: Promise<{ brand: string; model: string }> }): Promise<Metadata> {
  const { brand, model } = await params;
  const all = await getAllPrices();
  const rows = modelPageRows(all, brand, model);
  const name = rows[0] ? `${rows[0].brand} ${rows[0].model}` : null;
  if (!name) return { title: "Model" };
  const title = `${name} Repair Costs: ${rows.length === 1 ? "1 Real Price" : rows.length + " Real Prices"} | ${site.name}`;
  const names = repairNames(rows);
  const lead = `Real prices for ${name} repairs`;
  const withList = `${lead}: ${joinList(names.slice(0, 4))}. ${pricesWord(rows.length)}, each with a source link.`;
  const description = withList.length <= 160 ? withList : `${lead}. ${pricesWord(rows.length)}, each with a source link.`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/${brand}/model/${model}` },
    robots: rows.length >= 3 ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { type: "website", siteName: site.name, images: socialImages, title, description, url: `${siteOrigin}/${brand}/model/${model}` },
    twitter: { card: "summary_large_image", images: ["/og.png"], title, description },
  };
}

export default async function ModelPage({ params }: { params: Promise<{ brand: string; model: string }> }) {
  const { brand, model } = await params;
  const all = await getAllPrices();
  const rows = modelPageRows(all, brand, model);
  if (rows.length === 0) notFound();
  const sample = rows[0];
  const name = `${sample.brand} ${sample.model}`;
  const groups = [...new Set(rows.map((price) => price.repairSlug))];
  const info = brandContentBySlug(brand);
  const stats = seoStats(rows);
  const names = repairNames(rows);
  const crumbs = [{ href: "/", label: "Home" }, { href: `/${brand}`, label: sample.brand }, { label: sample.model ?? model }];
  const path = `/${brand}/model/${model}`;
  const intro = `We have ${pricesWord(rows.length)} for the ${name}${names.length ? `, covering ${joinList(names)}` : ""}.${stats.count > 0 ? ` Whole-job prices run from ${money(stats.low)} to ${money(stats.high)}${stats.count >= 3 ? `, median ${money(stats.median)}` : ""}.` : " None of these are whole-job prices, so there is no overall range."} Each price links to its source.`;
  const otherModels = new Map<string, string>();
  for (const price of all) {
    if (price.brandSlug !== brand || !price.model) continue;
    const slug = modelSlug(price.model);
    if (slug !== model && modelSlugPattern.test(slug) && !otherModels.has(slug)) otherModels.set(slug, price.model);
  }
  const otherCounts = [...otherModels.entries()]
    .map(([slug, label]) => ({ slug, label, count: modelPageRows(all, brand, slug).length }))
    .filter((item) => item.count >= 3)
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
  const dataset = stats.count >= 3
    ? priceDataset({ origin: siteOrigin, path, name: `${name} repair costs: prices owners paid`, description: intro, stats, keywords: [`${name} repair cost`.toLowerCase(), "tractor repair cost"], modified: dataLastModified() })
    : null;
  return (
    <article className="shell">
      <Breadcrumbs crumbs={crumbs} extra={dataset ? [dataset] : []} />
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="font-display text-[28px] leading-[34px] font-extrabold min-[640px]:text-[36px]">{name} Repair Costs</h1>
        {info ? <a className="inline-flex h-10 items-center rounded-[4px] border border-n-300 px-3 text-[15px] font-semibold no-underline" href={info.tractorDataUrl} target="_blank" rel="noopener noreferrer">TractorData specs ↗</a> : null}
      </div>
      <p className="mt-2 max-w-[70ch] text-[16px] leading-6">{intro}</p>
      {groups.map((slug) => {
        const set = rows.filter((price) => price.repairSlug === slug);
        const head = headlinePrices(set).rows.map(statPrice).sort((a, b) => a - b);
        const typical = head.length >= 5 ? money(roundStat(head[Math.floor((head.length - 1) / 2)] ?? 0)) : null;
        const label = repairLabel(slug, set[0]?.repair ?? slug);
        const pageRows = headlinePrices(all.filter((price) => price.brandSlug === brand && price.repairSlug === slug)).rows.length;
        return (
          <section key={slug} className="mt-8">
            <h2 className="font-display text-[22px] font-bold">{name} {label} cost {typical ? `· typical ${typical}` : ""} <span className="text-[14px] font-medium text-n-600">({pricesWord(set.length)})</span></h2>
            <PriceList rows={set} />
            {pageRows >= 3 && !isCatchAllRepair(slug) ? <p className="mt-3 text-[15px]"><Link className="font-semibold text-brand-700 underline" href={`/${brand}/${slug}`}>All {sample.brand} {label.toLowerCase()} prices ({pageRows})</Link></p> : null}
          </section>
        );
      })}
      <p className="mt-8 text-[16px]">No price for your repair? <Link className="font-semibold text-brand-700 underline" href={`/add?brand=${brand}`}>Add one</Link></p>
      <section className="mt-8">
        <h2 className="font-display text-[22px] font-bold">More {sample.brand} prices</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          <li><Link className="inline-flex h-10 items-center rounded-[4px] border border-n-300 px-3 text-[14px] font-semibold text-n-900 no-underline" href={`/${brand}`}>All {sample.brand} repair costs</Link></li>
          {otherCounts.map((item) => (
            <li key={item.slug}><Link className="inline-flex h-10 items-center rounded-[4px] border border-n-300 px-3 text-[14px] font-semibold text-n-900 no-underline" href={`/${brand}/model/${item.slug}`}>{sample.brand} {item.label}</Link></li>
          ))}
        </ul>
      </section>
    </article>
  );
}
