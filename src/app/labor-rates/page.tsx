import type { Metadata } from "next";
import Link from "next/link";
import ratesFile from "@/data/labor-rates.json";
import { site, siteOrigin } from "@/config";
import { socialImages } from "@/lib/seo";
import { RangeBar } from "@/components/range-bar";
import { money, sourceHost } from "@/lib/format";
import { median, percentile, roundStat } from "@/lib/stats";

export const metadata: Metadata = {
  title: { absolute: `Dealer vs independent tractor labor rates | ${site.name}` },
  description: "Hourly tractor repair labor rates from dealers and independent shops, with the shop, place and source for each rate. Not mixed into whole-job prices.",
  alternates: { canonical: "/labor-rates" },
  openGraph: { type: "website", siteName: site.name, images: socialImages, title: "Dealer vs independent tractor labor rates", url: `${siteOrigin}/labor-rates` },
  twitter: { card: "summary_large_image", images: ["/og.png"], title: "Dealer vs independent tractor labor rates" },
};

type Rate = { rate: number; rateType: string; shop: string; provider: string; brand: string | null; city: string | null; state: string | null; sourceUrl: string; asOf: string; note: string | null };

export default function LaborRatesPage() {
  const rates = ratesFile.rates as Rate[];
  const dealer = rates.filter((rate) => rate.provider === "dealer").map((rate) => rate.rate).sort((a, b) => a - b);
  const independent = rates.filter((rate) => rate.provider === "independent").map((rate) => rate.rate).sort((a, b) => a - b);
  const all = [...dealer, ...independent].sort((a, b) => a - b);
  const axisMin = all[0] ?? 0;
  const axisMax = all[all.length - 1] ?? 0;
  return (
    <article className="shell">
      <h1 className="font-display text-[28px] leading-[34px] font-extrabold min-[640px]:text-[36px] min-[640px]:leading-[42px]">Dealer vs independent labor</h1>
      <p className="mt-3 max-w-[68ch] text-[18px] leading-7">Labor-only, per hour unless the note says otherwise. These rates are not mixed into the typical whole-job price.</p>
      <div className="mt-8 hidden md:block">
        <table className="w-full text-left">
          <thead>
            <tr className="h-10 text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">
              <th>Shop type</th><th>Median</th><th>Middle half</th><th>Range</th><th className="text-right">Prices</th>
            </tr>
          </thead>
          <tbody>
            <RateRow label="Dealer" values={dealer} axisMin={axisMin} axisMax={axisMax} />
            <RateRow label="Independent" values={independent} axisMin={axisMin} axisMax={axisMax} />
          </tbody>
        </table>
      </div>
      <ul className="mt-6 divide-y divide-n-200 border-y border-n-200 md:hidden">
        <li className="py-3"><p className="font-semibold">Dealer</p><p className="tabular-nums">{summary(dealer)}</p></li>
        <li className="py-3"><p className="font-semibold">Independent</p><p className="tabular-nums">{summary(independent)}</p></li>
      </ul>
      <h2 className="mt-10 font-display text-[22px] font-bold">Rates by shop ({rates.length})</h2>
      <ul className="mt-3 divide-y divide-n-200 border-y border-n-200 md:hidden">
        {rates.map((rate) => {
          const host = sourceHost(rate.sourceUrl);
          return (
            <li key={`${rate.shop}-${rate.rateType}-${rate.rate}`} className="py-3">
              <p className="font-display text-[20px] font-bold tabular-nums">{money(rate.rate)}<span className="text-[14px] font-semibold text-n-600"> /hr</span></p>
              <p className="mt-1">{rate.shop}</p>
              <p className="text-[14px] text-n-600">Shop (as reported) · {rate.provider === "dealer" ? "Dealer" : "Independent"}</p>
              {host ? <a className="inline-flex min-h-11 items-center break-all text-[14px] font-semibold text-brand-700 underline" href={rate.sourceUrl} target="_blank" rel="noopener noreferrer">{host} ↗</a> : null}
            </li>
          );
        })}
      </ul>
      <div className="mt-3 hidden overflow-x-auto md:block">
        <table className="w-full min-w-[640px] text-left">
          <thead>
            <tr className="h-10 bg-n-50 text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">
              <th className="px-3 text-right">Rate /hr</th><th className="px-3">Shop (as reported)</th><th className="px-3">Where</th><th className="px-3">Type</th><th className="px-3">Source</th>
            </tr>
          </thead>
          <tbody>
            {rates.map((rate) => {
              const host = sourceHost(rate.sourceUrl);
              const where = [rate.city, rate.state].filter(Boolean).join(", ");
              return (
                <tr key={`${rate.shop}-${rate.rateType}-${rate.rate}`} className="h-14 border-b border-n-200">
                  <td className="px-3 text-right font-display text-[20px] font-bold tabular-nums">{money(rate.rate)}</td>
                  <td className="px-3">{rate.shop}<span className="mt-1 block text-[14px] text-n-600">{rate.provider === "dealer" ? "Dealer" : "Independent"}{rate.brand ? ` · ${rate.brand}` : ""}</span></td>
                  <td className="px-3 text-[14px]">{where || "—"}</td>
                  <td className="px-3 text-[14px]">{rate.rateType}</td>
                  <td className="px-3">{host ? <a className="inline-flex min-h-11 items-center text-[14px] font-semibold text-brand-700 underline" href={rate.sourceUrl} target="_blank" rel="noopener noreferrer">{host} ↗</a> : null}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-6"><Link className="font-semibold text-brand-700 underline" href="/methodology">How we get these prices</Link></p>
    </article>
  );
}

function summary(values: number[]) {
  if (values.length === 0) return "No rates yet";
  const mid = median(values);
  return `${money(roundStat(mid))} median · ${values.length} rates · ${money(values[0] ?? 0)}–${money(values[values.length - 1] ?? 0)}`;
}

function RateRow({ label, values, axisMin, axisMax }: { label: string; values: number[]; axisMin: number; axisMax: number }) {
  const mid = values.length ? median(values) : 0;
  const p25 = values.length ? percentile(values, 0.25) : axisMin;
  const p75 = values.length ? percentile(values, 0.75) : axisMax;
  return (
    <tr className="h-14 border-t border-n-200">
      <td className="font-semibold">{label}</td>
      <td className="font-display text-[32px] font-bold tabular-nums">{values.length >= 3 ? money(roundStat(mid)) : "—"}</td>
      <td className="text-[14px] tabular-nums">{values.length >= 3 ? `${money(roundStat(p25))}–${money(roundStat(p75))}` : "—"}</td>
      <td>{values.length > 0 ? <RangeBar min={axisMin} max={axisMax} p25={p25} p75={p75} median={mid} compact band={values.length >= 3} /> : null}</td>
      <td className="text-right tabular-nums">{values.length}</td>
    </tr>
  );
}
