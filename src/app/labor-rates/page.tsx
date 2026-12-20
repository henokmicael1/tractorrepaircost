import type { Metadata } from "next";
import Link from "next/link";
import ratesFile from "@/data/labor-rates.json";
import { site, siteOrigin } from "@/config";
import { socialImages } from "@/lib/seo";
import { HeroListCard, LandingHero, StatsStrip, TableKey } from "@/components/landing-hero";
import { money, sourceHost } from "@/lib/format";
import { median, percentile, roundStat } from "@/lib/stats";
import { laborTakeaway, rateTypeLabel, shopLabel } from "@/lib/takeaways";

export const metadata: Metadata = {
  title: { absolute: "Dealer vs independent tractor labor rates | " + site.name },
  description: "Hourly tractor repair labor rates from dealers and independent shops, with the shop, place and source for each rate. Not mixed into whole-job prices.",
  alternates: { canonical: "/labor-rates" },
  openGraph: { type: "website", siteName: site.name, images: socialImages, title: "Dealer vs independent tractor labor rates", url: siteOrigin + "/labor-rates" },
  twitter: { card: "summary_large_image", images: ["/og.png"], title: "Dealer vs independent tractor labor rates" },
};

type Rate = { rate: number; rateType: string; shop: string; provider: string; brand: string | null; city: string | null; state: string | null; sourceUrl: string; asOf: string; note: string | null };

function group(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  return {
    count: sorted.length,
    typical: sorted.length ? roundStat(median(sorted)) : 0,
    band: sorted.length >= 3 ? money(roundStat(percentile(sorted, 0.25))) + "–" + money(roundStat(percentile(sorted, 0.75))) : null,
    span: sorted.length ? money(sorted[0] ?? 0) + "–" + money(sorted[sorted.length - 1] ?? 0) : null,
  };
}

export default function LaborRatesPage() {
  const rates = ratesFile.rates as Rate[];
  const dealer = group(rates.filter((rate) => rate.provider === "dealer").map((rate) => rate.rate));
  const independent = group(rates.filter((rate) => rate.provider === "independent").map((rate) => rate.rate));
  const takeaway = laborTakeaway(dealer, independent);
  const rows = [{ label: "Dealer", ...dealer }, { label: "Independent shop", ...independent }];
  const sorted = [...rates].sort((a, b) => (a.provider === b.provider ? b.rate - a.rate : a.provider === "dealer" ? -1 : 1));
  return (
    <article>
      <LandingHero
        crumbs={[{ href: "/", label: "Home" }, { label: "Labor rates" }]}
        eyebrow="Hourly labor · real shop rates"
        title="Dealer vs independent labor rates"
        answer={takeaway ?? undefined}
        sub={"Typical dealer rate " + money(dealer.typical) + " an hour (" + dealer.count + " rates), independent shops " + money(independent.typical) + " (" + independent.count + " rates). Labor only, so these are not mixed into the whole-job repair prices."}
        asideDesktopOnly
        aside={<HeroListCard title="Typical rate per hour" rows={rows.map((row) => ({ href: "#shops", label: row.label, note: row.count + " rates" + (row.band ? ", most " + row.band : ""), value: row.count >= 3 ? money(row.typical) : null }))} footer="Typical = the middle rate. Half of shops charge more, half less." />}
        chips={[{ href: "/check", label: "Check a quote", strong: true }, { href: "#shops", label: "See every shop" }, { href: "/repairs", label: "Whole-job repair prices" }]}
      />
      <StatsStrip items={[
        { value: String(rates.length), label: "Hourly rates" },
        { value: money(dealer.typical) + " / " + money(independent.typical), label: "Dealer / independent typical" },
        { label: "Every rate links to its source", icon: "link" },
        { label: "How we collect prices", icon: "check", href: "/methodology" },
      ]} />
      <div className="shell after-hero">
        <h2 className="font-display text-[22px] font-bold sm:text-[24px]">Hourly rate by shop type</h2>
        <TableKey><strong>Typical</strong> is the middle rate: half of shops charge more, half charge less. <strong>Most charge between</strong> is where the middle half of rates fall. Field calls and mobile service are included; many shops also add a trip charge.</TableKey>
        <table className="mt-3 hidden w-full text-left md:table">
          <thead>
            <tr className="h-10 border-b border-n-300 text-[13px] font-semibold text-n-600">
              <th>Shop type</th><th>Typical rate per hour</th><th>Most charge between</th><th>Lowest to highest</th><th className="text-right">Rates</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="h-16 border-b border-n-200">
                <td className="font-semibold">{row.label}</td>
                <td className="font-display text-[28px] font-bold tabular-nums">{row.count >= 3 ? money(row.typical) : "-"}</td>
                <td className="tabular-nums">{row.band ?? "-"}</td>
                <td className="text-[15px] text-n-600 tabular-nums">{row.span ?? "-"}</td>
                <td className="text-right tabular-nums">{row.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="mt-3 divide-y divide-n-200 border-y border-n-200 md:hidden">
          {rows.map((row) => (
            <li key={row.label} className="flex items-center justify-between gap-3 py-3">
              <span className="min-w-0"><span className="block font-semibold">{row.label}</span><span className="block text-[14px] text-n-600">{row.band ? "Most charge " + row.band : row.span} · {row.count} rates</span></span>
              <span className="shrink-0 text-right"><span className="block font-display text-[24px] font-bold tabular-nums">{row.count >= 3 ? money(row.typical) : "-"}</span><span className="block text-[12px] text-n-600">typical / hr</span></span>
            </li>
          ))}
        </ul>
        <h2 id="shops" className="mt-10 scroll-mt-24 font-display text-[22px] font-bold sm:text-[24px]">Every rate, by shop ({rates.length})</h2>
        <p className="mt-1 text-[15px] text-n-600">Dealers first, highest rate first. Each rate links to the shop page or post where it was published.</p>
        <ul className="mt-3 divide-y divide-n-200 border-y border-n-200 md:hidden">
          {sorted.map((rate, index) => {
            const host = sourceHost(rate.sourceUrl);
            const where = [rate.city, rate.state].filter(Boolean).join(", ");
            return (
              <li key={shopLabel(rate.shop, rate.provider) + "-" + rate.rateType + "-" + rate.rate + "-" + index} className="py-3">
                <p className="flex flex-wrap items-baseline gap-x-2"><span className="font-display text-[20px] font-bold tabular-nums">{money(rate.rate)}<span className="text-[14px] font-semibold text-n-600"> /hr</span></span><span className="text-[14px] text-n-600">{rateTypeLabel(rate.rateType)}</span></p>
                <p className="mt-1 font-semibold">{shopLabel(rate.shop, rate.provider)}</p>
                <p className="text-[14px] text-n-600">{[rate.provider === "dealer" ? "Dealer" : "Independent", rate.brand, where].filter(Boolean).join(" · ")}</p>
                {rate.note ? <p className="mt-1 text-[14px] text-n-700">{rate.note}</p> : null}
                {host ? <a className="inline-flex min-h-11 items-center break-all text-[14px] font-semibold text-brand-700 underline" href={rate.sourceUrl} target="_blank" rel="noopener noreferrer">{host} ↗</a> : null}
              </li>
            );
          })}
        </ul>
        <div className="mt-3 hidden md:block">
          <table className="w-full text-left">
            <thead>
              <tr className="h-10 border-b border-n-300 bg-n-50 text-[13px] font-semibold text-n-600">
                <th className="px-3 text-right">Rate per hour</th><th className="px-3">Shop</th><th className="px-3">Where</th><th className="px-3">Kind of work</th><th className="px-3">Source</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((rate, index) => {
                const host = sourceHost(rate.sourceUrl);
                const where = [rate.city, rate.state].filter(Boolean).join(", ");
                return (
                  <tr key={shopLabel(rate.shop, rate.provider) + "-" + rate.rateType + "-" + rate.rate + "-" + index} className="border-b border-n-200 align-top hover:bg-n-50">
                    <td className="px-3 py-3 text-right font-display text-[20px] font-bold tabular-nums">{money(rate.rate)}</td>
                    <td className="px-3 py-3"><span className="font-semibold">{shopLabel(rate.shop, rate.provider)}</span><span className="mt-0.5 block text-[14px] text-n-600">{rate.provider === "dealer" ? "Dealer" : "Independent"}{rate.brand ? " · " + rate.brand : ""}{rate.note ? " · " + rate.note : ""}</span></td>
                    <td className="px-3 py-3 text-[15px]">{where || "-"}</td>
                    <td className="px-3 py-3 text-[15px]">{rateTypeLabel(rate.rateType)}</td>
                    <td className="px-3 py-2">{host ? <a className="inline-flex min-h-11 items-center text-[14px] font-semibold text-brand-700 underline" href={rate.sourceUrl} target="_blank" rel="noopener noreferrer">{host} ↗</a> : null}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-6 text-[15px] text-n-600"><Link className="font-semibold text-brand-700 underline" href="/methodology">How we get these prices</Link>.</p>
      </div>
    </article>
  );
}
