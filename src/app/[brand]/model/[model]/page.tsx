import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { site, siteOrigin } from "@/config";
import { brandContentBySlug } from "../../../../../content/brands";
import { money } from "@/lib/format";
import { prices } from "@/lib/assemble";
import { modelSlug } from "@/lib/search";
import { headlinePrices, roundStat, statPrice } from "@/lib/stats";

const slugPattern = /^[a-z0-9]{1,40}$/;

export async function generateMetadata({ params }: { params: Promise<{ brand: string; model: string }> }): Promise<Metadata> {
  const { brand, model } = await params;
  const all = await prices();
  const rows = all.filter((price) => price.brandSlug === brand && price.model && modelSlug(price.model) === model);
  const name = rows[0] ? `${rows[0].brand} ${rows[0].model}` : null;
  if (!name) return { title: "Model" };
  const count = rows.length;
  return {
    title: { absolute: `${name} repair costs | ${site.name}` },
    description: count >= 3
      ? `${count} prices for a ${name}, each with a source.`
      : `Prices we have for a ${name}. Each price links to its source.`,
    alternates: { canonical: `/${brand}/model/${model}` },
    robots: count >= 3 ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { title: `${name} repair costs`, url: `${siteOrigin}/${brand}/model/${model}` },
  };
}

export default async function ModelPage({ params }: { params: Promise<{ brand: string; model: string }> }) {
  const { brand, model } = await params;
  if (!slugPattern.test(brand) || !slugPattern.test(model) || brand === "unknown") notFound();
  const all = await prices();
  const rows = all.filter((price) => price.brandSlug === brand && price.model && modelSlug(price.model) === model);
  if (rows.length === 0) notFound();
  const sample = rows[0];
  const name = `${sample.brand} ${sample.model}`;
  const repairs = [...new Set(rows.map((price) => price.repairSlug))].map((slug) => {
    const set = headlinePrices(rows.filter((price) => price.repairSlug === slug)).rows;
    const values = set.map(statPrice).sort((a, b) => a - b);
    return {
      slug,
      name: rows.find((price) => price.repairSlug === slug)?.repair ?? slug,
      count: set.length,
      typical: set.length >= 5 ? money(roundStat(values[Math.floor((values.length - 1) / 2)] ?? 0)) : null,
    };
  });
  const info = brandContentBySlug(brand);
  return (
    <article>
      <nav className="text-[16px]"><Link className="text-field underline" href={`/${brand}`}>{sample.brand}</Link> › <span aria-current="page">{sample.model}</span></nav>
      <h1 className="mt-4 font-display text-[32px] font-bold leading-[38px]">How much do {name} repairs cost?</h1>
      <p className="mt-3 text-[18px] leading-7">{rows.length} prices for this model. Each one links to its source on the repair page.</p>
      <ul className="mt-8 grid gap-3 lg:grid-cols-2">
        {repairs.map((repair) => (
          <li key={repair.slug}>
            <Link href={`/${brand}/${repair.slug}`} className="tile block min-h-[88px] p-4 text-ink no-underline">
              <span className="block text-[20px] font-semibold">{repair.name}</span>
              <span className="mt-1 block text-[16px] text-muted">{repair.count > 0 ? `${repair.count} whole-job prices${repair.typical ? ` · typical ${repair.typical}` : ""}` : "See the prices"}</span>
            </Link>
          </li>
        ))}
      </ul>
      {info ? <p className="mt-8"><a className="text-field underline" href={info.tractorDataUrl} target="_blank" rel="noopener noreferrer">{sample.brand} specs on TractorData.com</a></p> : null}
      <p className="mt-4"><Link className="text-field underline" href={`/add?brand=${brand}`}>Add what you paid</Link></p>
    </article>
  );
}
