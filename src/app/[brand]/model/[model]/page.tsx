import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { site, siteOrigin } from "@/config";
import { PriceList } from "@/components/price-list";
import { brandContentBySlug } from "../../../../../content/brands";
import { money } from "@/lib/format";
import { pricesWord } from "@/lib/format";
import { getAllPrices } from "@/lib/catalog";
import { modelSlug } from "@/lib/search";
import { headlinePrices, roundStat, statPrice } from "@/lib/stats";

const slugPattern = /^[a-z0-9]{1,40}$/;

export async function generateMetadata({ params }: { params: Promise<{ brand: string; model: string }> }): Promise<Metadata> {
  const { brand, model } = await params;
  const all = await getAllPrices();
  const rows = all.filter((price) => price.brandSlug === brand && price.model && modelSlug(price.model) === model);
  const name = rows[0] ? `${rows[0].brand} ${rows[0].model}` : null;
  if (!name) return { title: "Model" };
  return {
    title: { absolute: `${name} repair costs | ${site.name}` },
    description: `${pricesWord(rows.length)} for a ${name}, each with a source.`,
    alternates: { canonical: `/${brand}/model/${model}` },
    robots: rows.length >= 3 ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { title: `${name} repair costs`, url: `${siteOrigin}/${brand}/model/${model}` },
  };
}

export default async function ModelPage({ params }: { params: Promise<{ brand: string; model: string }> }) {
  const { brand, model } = await params;
  if (!slugPattern.test(brand) || !slugPattern.test(model) || brand === "unknown") notFound();
  const all = await getAllPrices();
  const rows = all.filter((price) => price.brandSlug === brand && price.model && modelSlug(price.model) === model);
  if (rows.length === 0) notFound();
  const sample = rows[0];
  const name = `${sample.brand} ${sample.model}`;
  const groups = [...new Set(rows.map((price) => price.repairSlug))];
  const info = brandContentBySlug(brand);
  return (
    <article className="shell">
      <nav className="text-[14px] text-n-600"><Link className="no-underline hover:underline" href={`/${brand}`}>{sample.brand}</Link> › {sample.model}</nav>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="font-display text-[28px] leading-[34px] font-extrabold min-[640px]:text-[36px]">How much do {name} repairs cost?</h1>
        {info ? <a className="inline-flex h-10 items-center rounded-[4px] border border-n-300 px-3 text-[15px] font-semibold no-underline" href={info.tractorDataUrl} target="_blank" rel="noopener noreferrer">TractorData specs ↗</a> : null}
      </div>
      <p className="mt-2 text-[16px]">{pricesWord(rows.length)} on this page, listed below.</p>
      {groups.map((slug) => {
        const set = rows.filter((price) => price.repairSlug === slug);
        const head = headlinePrices(set).rows.map(statPrice).sort((a, b) => a - b);
        const typical = head.length >= 5 ? money(roundStat(head[Math.floor((head.length - 1) / 2)] ?? 0)) : null;
        return (
          <section key={slug} className="mt-8">
            <h2 className="font-display text-[22px] font-bold">{set[0]?.repair} {typical ? `· typical ${typical}` : ""} <span className="text-[14px] font-medium text-n-600">({pricesWord(set.length)})</span></h2>
            <PriceList rows={set} />
          </section>
        );
      })}
      <p className="mt-8 text-[16px]">No price for your repair? <Link className="font-semibold text-brand-700 underline" href={`/add?brand=${brand}`}>Add one</Link></p>
    </article>
  );
}
