import type { Metadata } from "next";
import Link from "next/link";
import { site, siteOrigin } from "@/config";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { importedPrices } from "@/lib/catalog";
import { money } from "@/lib/format";
import { CSV_FIELDS, CSV_PATH } from "@/lib/public-csv";
import { dataLastModified, isCatchAllRepair, repairLabel, seoStats, socialImages } from "@/lib/seo";
import { headlinePrices } from "@/lib/stats";

const title = "Tractor Repair Price Data: Free CSV With Sources";
const description = "Download every tractor repair price on TractorRepairCost as one CSV file, with brand, model, repair, paid or quoted, year and a link to the source post.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/data" },
  openGraph: { type: "website", siteName: site.name, images: socialImages, title, description, url: `${siteOrigin}/data` },
  twitter: { card: "summary_large_image", images: ["/og.png"], title, description },
};

function longDate(iso: string): string {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export default function DataPage() {
  const all = importedPrices();
  const modified = dataLastModified();
  const whole = headlinePrices(all).rows;
  const brandNames = new Set(all.filter((row) => row.brandSlug !== "unknown").map((row) => row.brand));
  const repairNames = new Set(all.filter((row) => !isCatchAllRepair(row.repairSlug)).map((row) => row.repairSlug));
  const years = all.map((row) => row.year).filter((year): year is number => typeof year === "number");
  const first = Math.min(...years);
  const last = Math.max(...years);
  const sources = new Map<string, number>();
  for (const row of all) sources.set(row.sourceName, (sources.get(row.sourceName) ?? 0) + 1);
  const sourceList = [...sources.entries()].sort((a, b) => b[1] - a[1]);
  const byRepair = new Map<string, typeof all>();
  for (const row of all) {
    if (isCatchAllRepair(row.repairSlug)) continue;
    const list = byRepair.get(row.repairSlug) ?? [];
    list.push(row);
    byRepair.set(row.repairSlug, list);
  }
  const table = [...byRepair.entries()]
    .map(([slug, rows]) => ({ slug, name: repairLabel(slug, rows[0]?.repair), total: rows.length, stats: seoStats(rows) }))
    .filter((item) => item.stats.count >= 3)
    .sort((a, b) => b.stats.count - a.stats.count || a.name.localeCompare(b.name));
  const dataset = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "Tractor repair prices reported by owners and public forums",
    description: `${all.length} tractor repair prices across ${brandNames.size} brands and ${repairNames.size} repair types, each with a link to the source post. Includes whole-job, parts-only and labor-only prices, marked paid or quoted.`,
    url: `${siteOrigin}/data`,
    identifier: `${siteOrigin}/data`,
    isAccessibleForFree: true,
    inLanguage: "en",
    keywords: ["tractor repair cost", "tractor repair prices", "compact tractor", "farm equipment repair", "Kubota", "John Deere"],
    creator: { "@type": "Organization", name: site.name, url: siteOrigin },
    publisher: { "@type": "Organization", name: site.name, url: siteOrigin },
    datePublished: "2026-12-14",
    dateModified: modified,
    temporalCoverage: `${first}/${last}`,
    spatialCoverage: "United States",
    measurementTechnique: "Prices reported in public forum posts and by owners, each linked to its source and checked against it.",
    variableMeasured: CSV_FIELDS.map((field) => ({ "@type": "PropertyValue", name: field.name, description: field.meaning })),
    distribution: [{ "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: `${siteOrigin}${CSV_PATH}`, name: "tractor-repair-prices.csv" }],
  };
  const cite = `TractorRepairCost. Tractor repair prices reported by owners and public forums [data set]. ${longDate(modified)}. ${siteOrigin}/data`;
  return (
    <article className="shell pb-16">
      <Breadcrumbs crumbs={[{ href: "/", label: "Home" }, { label: "Data" }]} extra={[dataset]} />
      <div className="max-w-[68ch]">
        <h1 className="mt-2 font-display text-[28px] leading-[34px] font-extrabold min-[640px]:text-[36px] min-[640px]:leading-[42px]">Tractor repair price data</h1>
        <p className="mt-3 text-[18px] leading-7">All {all.length} prices on this site in one file, free to download. Each row has the brand, model, repair, price, whether it was paid or quoted, the year, and a link to the post it came from. Last updated {longDate(modified)}.</p>
        <p className="mt-5"><a className="inline-flex h-12 items-center rounded-[4px] bg-brand-700 px-5 text-[16px] font-semibold text-white no-underline" href={CSV_PATH} download>Download the CSV ({all.length} rows)</a></p>
        <div className="mt-8 space-y-8 text-[18px] leading-7">
          <section>
            <h2 className="font-display text-[24px] font-semibold">What is in it</h2>
            <p className="mt-2">{all.length} prices for {repairNames.size} kinds of repair on {brandNames.size} tractor brands, from {first} to {last}. {whole.length} are whole-job prices, which are the ones used for typical prices. The rest are parts-only or labor-only prices, listed on their own. Most come from {sourceList.slice(0, 3).map(([name, count]) => `${name} (${count})`).join(", ")}.</p>
          </section>
          <section>
            <h2 className="font-display text-[24px] font-semibold">Whole-job prices by repair</h2>
            <p className="mt-2">Repairs with at least three whole-job prices. Open a repair to see each price and its source.</p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-[16px]">
                <thead>
                  <tr className="h-10 text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase"><th>Repair</th><th className="text-right">Prices</th><th className="text-right">Median</th><th className="text-right">Range</th></tr>
                </thead>
                <tbody>
                  {table.map((item) => (
                    <tr key={item.slug} className="h-11 border-t border-n-200">
                      <td><Link className="font-semibold text-brand-700 underline" href={`/repairs/${item.slug}`}>{item.name}</Link></td>
                      <td className="text-right tabular-nums">{item.stats.count}</td>
                      <td className="text-right tabular-nums">{money(item.stats.median)}</td>
                      <td className="text-right tabular-nums">{money(item.stats.low)}–{money(item.stats.high)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <section>
            <h2 className="font-display text-[24px] font-semibold">The columns</h2>
            <dl className="mt-2 divide-y divide-n-200 border-y border-n-200">
              {CSV_FIELDS.map((field) => (
                <div key={field.name} className="py-2">
                  <dt className="font-mono text-[15px] font-semibold">{field.name}</dt>
                  <dd className="text-[16px] leading-6">{field.meaning}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section>
            <h2 className="font-display text-[24px] font-semibold">How to read it</h2>
            <p className="mt-2">These are prices people reported, not a survey. A quote is what a shop said it would charge, and it may not be what was paid. Prices vary with the tractor, the parts and the region, and older prices are from older years. Small groups are only a rough idea. <Link className="font-semibold text-brand-700 underline" href="/methodology">Here is how we get and check each price.</Link></p>
          </section>
          <section>
            <h2 className="font-display text-[24px] font-semibold">Using it</h2>
            <p className="mt-2">You are welcome to use this file for your own work, a story, or a school project. If you publish something, please credit TractorRepairCost and link to this page. If you spot a wrong price, <a className="font-semibold text-brand-700 underline" href="mailto:privacy@tractorrepaircost.com">email us</a> and we will check it.</p>
            <p className="mt-3 text-[16px] leading-6"><span className="font-semibold">Suggested citation:</span> {cite}</p>
          </section>
          <p><Link className="font-semibold text-brand-700 underline" href="/guides">Read the repair guides</Link> · <Link className="font-semibold text-brand-700 underline" href="/repairs">Browse prices by repair</Link></p>
        </div>
      </div>
    </article>
  );
}
