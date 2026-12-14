import type { Metadata } from "next";
import Link from "next/link";
import { site, siteOrigin } from "@/config";
import { LandingHero } from "@/components/landing-hero";
import { RepairReplaceCalc, type CalcData } from "@/components/repair-replace-calc";
import { brandContent } from "../../../content/brands";
import { money } from "@/lib/format";
import { importedPrices } from "@/lib/catalog";
import type { PriceRecord } from "@/lib/normalize";
import { repairTypes } from "@/lib/prepared";
import type { RepairStat } from "@/lib/replace";
import { isCatchAllRepair, repairLabel, socialImages } from "@/lib/seo";
import { headlinePrices, median, percentile, roundStat, statPrice } from "@/lib/stats";

const title = "Repair or Replace Your Tractor? A Free Calculator";
const description = "Weigh a tractor repair quote against what the tractor is worth, and see how it compares with real prices owners paid. Plain rules of thumb, no sign-up.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/repair-or-replace" },
  robots: { index: true, follow: true },
  openGraph: { type: "website", siteName: site.name, images: socialImages, title, description, url: siteOrigin + "/repair-or-replace" },
  twitter: { card: "summary_large_image", images: ["/og.png"], title, description },
};

function statFor(slug: string, label: string, rows: PriceRecord[]): RepairStat {
  const values = rows.map(statPrice).sort((a, b) => a - b);
  const enough = values.length >= 5;
  return {
    slug,
    label,
    count: values.length,
    low: values[0] ?? 0,
    high: values[values.length - 1] ?? 0,
    typical: enough ? roundStat(median(values)) : null,
    p25: enough ? roundStat(percentile(values, 0.25)) : null,
    p75: enough ? roundStat(percentile(values, 0.75)) : null,
  };
}

/** Built once per isolate from the bundled prices: small, plain data for the client calculator. */
function build(): { data: CalcData; total: number; brandCount: number; costliest: RepairStat[] } {
  const all = importedPrices();
  const head = headlinePrices(all).rows.filter((price) => price.brandSlug !== "unknown" && !isCatchAllRepair(price.repairSlug));
  const byRepair = new Map<string, PriceRecord[]>();
  const byBrandRepair = new Map<string, PriceRecord[]>();
  const byBrand = new Map<string, number>();
  for (const price of head) {
    byRepair.set(price.repairSlug, [...(byRepair.get(price.repairSlug) ?? []), price]);
    const key = price.brandSlug + "/" + price.repairSlug;
    byBrandRepair.set(key, [...(byBrandRepair.get(key) ?? []), price]);
    byBrand.set(price.brandSlug, (byBrand.get(price.brandSlug) ?? 0) + 1);
  }
  const names = new Map(repairTypes(all).map((repair) => [repair.slug, repairLabel(repair.slug, repair.name)]));
  const repairs = [...byRepair.entries()]
    .filter(([, rows]) => rows.length >= 3)
    .map(([slug, rows]) => statFor(slug, names.get(slug) ?? repairLabel(slug, rows[0]?.repair ?? slug), rows))
    .sort((a, b) => a.label.localeCompare(b.label));
  const known = new Set(repairs.map((repair) => repair.slug));
  const brandStats: Record<string, RepairStat> = {};
  for (const [key, rows] of byBrandRepair) {
    const slug = key.split("/")[1] ?? "";
    if (rows.length >= 3 && known.has(slug)) brandStats[key] = statFor(slug, names.get(slug) ?? slug, rows);
  }
  const brandNames = new Map(brandContent.map((brand) => [brand.slug, brand.name]));
  const brands = [...byBrand.entries()]
    .filter(([, count]) => count >= 3)
    .map(([slug]) => ({ slug, name: brandNames.get(slug) ?? head.find((price) => price.brandSlug === slug)?.brand ?? slug }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const costliest = repairs.filter((repair) => repair.typical !== null).sort((a, b) => (b.typical ?? 0) - (a.typical ?? 0)).slice(0, 5);
  return { data: { repairs, brands, brandStats }, total: head.length, brandCount: brands.length, costliest };
}

let built: ReturnType<typeof build> | null = null;

export default function RepairOrReplacePage() {
  built ??= build();
  const { data, total, brandCount, costliest } = built;
  const crumbs = [{ href: "/", label: "Home" }, { label: "Repair or replace?" }];
  const app = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Tractor repair or replace calculator",
    url: siteOrigin + "/repair-or-replace",
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    description,
  };
  return (
    <div>
      <LandingHero
        crumbs={crumbs}
        crumbExtra={[app]}
        eyebrow="Free tool · no sign-up"
        title="Repair or Replace Your Tractor?"
        answer="Put the quote next to what the tractor is worth."
        sub={"Enter the quote and a rough value. We show the repair as a share of the tractor's value and, if you pick the repair, how the quote compares with " + total + " real whole-job prices from " + brandCount + " brands. Nothing you type is saved."}
        aside={<RepairReplaceCalc data={data} />}
      />
      <div className="shell after-hero">
        <article className="max-w-[70ch] text-[17px] leading-7 text-n-900" data-calc-guide="">
          <h2 className="font-display text-[24px] font-bold">How the calculator decides</h2>
          <p className="mt-3">It starts with one question: how big is the repair next to the tractor? We divide the quote by the value you enter and use a plain rule of thumb many owners and mechanics use:</p>
          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li><strong>Under a quarter of the value (25%):</strong> repairing usually makes sense.</li>
            <li><strong>A quarter to a half (25% to 50%):</strong> a judgment call. Condition, how much you use it, and what else is wearing out decide it.</li>
            <li><strong>Over half (50%):</strong> get prices on a replacement too before you say yes.</li>
            <li><strong>More than the tractor is worth:</strong> replacing deserves a serious look, unless the tractor is hard to replace or worth more to you than its sale price.</li>
          </ul>
          <p className="mt-3">These lines are guidance, not a law. A tractor that does exactly the work you need, that you know inside out, can be worth fixing past half its value. One you were already tired of may not be worth a smaller repair.</p>

          <h2 className="mt-10 font-display text-[24px] font-bold">Is the quote itself fair?</h2>
          <p className="mt-3">If you pick the repair, we compare your quote with the real prices we have for it. Once a repair has 5 whole-job prices we show the typical price (the middle one) and the range where most owners landed. With fewer, we only show the lowest and highest, because a typical price from 3 or 4 prices would be a guess. If you pick a brand with enough prices for that repair, we use that brand's prices; otherwise all brands.</p>
          <p className="mt-3">A quote above most of our prices doesn't mean the shop is wrong. Ask what is included. Parts, hauling, and extra work found once the tractor is apart all change the number. A second quote is often the cheapest way to make a better call. You can also <Link className="font-semibold text-brand-700 underline" href="/check">check a quote in more detail</Link>.</p>

          <h2 className="mt-10 font-display text-[24px] font-bold">What it can't know</h2>
          <p className="mt-3">We ask for age and hours so you can see them next to the numbers, but we don't score them. Two tractors with the same hours can be in very different shape. If you know other big repairs are coming, add them to the quote and run it again. That is usually the honest answer to "is it worth it."</p>
          <p className="mt-3">The value you enter matters most. Look at what similar tractors, same model, similar hours and condition, are selling for near you. A dealer trade-in offer is usually lower than a private sale.</p>

          {costliest.length ? (
            <>
              <h2 className="mt-10 font-display text-[24px] font-bold">The costliest repairs in our prices</h2>
              <p className="mt-3">These are the repairs with the highest typical price in our data, the ones that most often raise the repair-or-replace question.</p>
              <ul className="mt-3 divide-y divide-n-200 border-y border-n-200">
                {costliest.map((repair) => (
                  <li key={repair.slug}><Link prefetch={false} className="flex min-h-12 items-center justify-between gap-3 py-2 text-n-900 no-underline hover:text-brand-700" href={"/repairs/" + repair.slug}><span className="min-w-0 font-semibold">{repair.label}</span><span className="shrink-0 text-[15px] text-n-600 tabular-nums">typical {money(repair.typical ?? 0)} · {repair.count} prices</span></Link></li>
                ))}
              </ul>
            </>
          ) : null}

          <p className="mt-10 text-[15px] leading-6 text-n-600">This page gives rules of thumb to help you think it through. It isn't financial advice. Prices come from owners and shops who shared them publicly, and each one links to its source on the <Link className="font-semibold text-brand-700 underline" href="/repairs">repair pages</Link>.</p>
        </article>
      </div>
    </div>
  );
}
