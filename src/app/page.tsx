import type { Metadata } from "next";
import Link from "next/link";
import { Check, Link2 } from "lucide-react";
import { DuotonePhoto } from "@/components/duotone-photo";
import { HomeQuote } from "@/components/home-quote";
import { HeroSearch } from "@/components/hero-search";
import { RangeBar } from "@/components/range-bar";
import { brandContent } from "../../content/brands";
import { repairContent } from "../../content/repairs";
import { site, siteOrigin } from "@/config";
import { jsonLd, repairLabel, socialImages } from "@/lib/seo";
import { prepared } from "@/lib/prepared";

const homeTitle = `Tractor Repair Costs: ${prepared.facts.prices} Real Prices With Sources | ${site.name}`;
const homeDescription = `See what tractor owners paid for clutch, hydrostatic transmission, hydraulic, injector and other repairs: ${prepared.facts.prices} real prices across ${prepared.facts.brands} brands, each with a source link. Check your shop quote.`;

export const metadata: Metadata = {
  title: { absolute: homeTitle },
  description: homeDescription.length <= 160 ? homeDescription : `${prepared.facts.prices} real tractor repair prices across ${prepared.facts.brands} brands, each with a source link. Check if your shop quote is in the usual range.`,
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: site.name, images: socialImages, title: homeTitle, url: siteOrigin },
  twitter: { card: "summary_large_image", images: ["/og.png"], title: homeTitle },
};

const siteGraph = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${siteOrigin}/#organization`,
      name: site.name,
      url: siteOrigin,
      logo: `${siteOrigin}/icon-512.png`,
      description: "A free site of real tractor repair prices from owners and public forums, each linked to its source.",
      email: "privacy@tractorrepaircost.com",
    },
    {
      "@type": "WebSite",
      "@id": `${siteOrigin}/#website`,
      name: site.name,
      url: siteOrigin,
      inLanguage: "en-US",
      publisher: { "@id": `${siteOrigin}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${siteOrigin}/repairs?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

const chips = [
  { href: "/kubota/clutch-replacement", label: "Kubota clutch" },
  { href: "/repairs/hydraulic-cylinder-reseal", label: "Hydraulic cylinder reseal" },
  { href: "/repairs/hydrostatic-transmission", label: "Hydrostatic transmission" },
  { href: "/repairs/injectors", label: "Injectors" },
];

export default function HomePage() {
  const facts = prepared.facts;
  const popular = prepared.popular;
  const brands = prepared.brands;

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(siteGraph) }} />
      <section className="relative overflow-hidden bg-ink text-white">
        <div className="relative mx-auto grid w-full max-w-[1200px] items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:py-12">
          <div>
          <p className="text-[12px] font-semibold tracking-[0.06em] text-[var(--on-ink)] uppercase">Independent repair price ledger</p>
          <h1 className="mt-3 max-w-[16ch] font-display text-[34px] leading-[38px] font-extrabold tracking-[-0.02em] sm:text-[48px] sm:leading-[52px]">What should that tractor repair cost?</h1>
          <p className="mt-4 max-w-[42ch] text-[18px] leading-7 text-[var(--on-ink)]">Real prices from owners and public forums. Every price links to its source.</p>
          <HeroSearch />
          <div className="mt-4 flex flex-wrap gap-2">
            {chips.map((chip) => (
              <Link key={chip.href} href={chip.href} className="inline-flex h-11 shrink-0 items-center rounded-[4px] border border-white/50 px-3 text-[14px] font-semibold whitespace-nowrap text-white no-underline">
                {chip.label}
              </Link>
            ))}
          </div>
          <p className="mt-6 text-[14px] text-[var(--on-ink)]">Independent. Not affiliated with or endorsed by any tractor maker.</p>
          </div>
          <DuotonePhoto name="shop" width={1120} height={840} alt="A mechanic tightening a bolt on an engine, with no maker's name visible." className="h-auto w-full rounded-[8px] border border-n-200 object-cover lg:h-[420px]" />
        </div>
      </section>
      <section aria-label="At a glance" className="border-y border-n-200 bg-n-50">
        <ul className="mx-auto grid w-full max-w-[1200px] grid-cols-2 gap-x-4 gap-y-8 px-4 py-8 sm:px-6 lg:grid-cols-4 lg:items-center lg:gap-0 lg:py-10">
          <li className="min-w-0">
            <p className="font-display text-[28px] leading-none font-bold text-ink tabular-nums lg:text-[32px]">{facts.prices}</p>
            <p className="mt-2 text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">Repair prices</p>
          </li>
          <li className="min-w-0 lg:border-l lg:border-n-200 lg:pl-8">
            <p className="font-display text-[28px] leading-none font-bold text-ink tabular-nums lg:text-[32px]">{facts.brands}</p>
            <p className="mt-2 text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">Tractor brands</p>
          </li>
          <li className="flex min-w-0 items-center gap-2 lg:border-l lg:border-n-200 lg:pl-8">
            <Link2 className="size-5 shrink-0 text-brand-700" aria-hidden />
            <p className="text-[15px] leading-5 text-n-900">Every price links to its source</p>
          </li>
          <li className="flex min-w-0 items-center gap-2 lg:border-l lg:border-n-200 lg:pl-8">
            <Check className="size-5 shrink-0 text-brand-700" aria-hidden />
            <p className="text-[15px] leading-5 text-n-900">Free, no sign-up</p>
          </li>
        </ul>
      </section>
      <section className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 sm:py-16">
        <div className="flex items-end justify-between gap-3">
          <h2 className="font-display text-[22px] font-bold sm:text-[24px]">Popular repairs</h2>
          <Link className="inline-flex min-h-11 items-center text-[14px] font-semibold text-brand-700 no-underline hover:underline" href="/repairs">See all repairs</Link>
        </div>
        <div className="mt-4 hidden md:block">
          <table className="w-full text-left">
            <thead>
              <tr className="h-10 text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">
                <th className="pr-4">Repair</th><th className="w-24">Typical</th><th className="hidden w-40 min-[1024px]:table-cell">Middle half</th><th className="w-40">Range</th><th className="w-16 text-right">Prices</th>
              </tr>
            </thead>
            <tbody>
              {popular.map((row) => (
                <tr key={row.href} className="h-14 border-t border-n-200">
                  <td className="pr-4"><Link className="inline-flex min-h-11 items-center font-semibold text-n-900 no-underline" href={row.href}>{row.name}</Link></td>
                  <td className="font-display text-[20px] font-bold tabular-nums">{row.typical}</td>
                  <td className="hidden text-[14px] tabular-nums min-[1024px]:table-cell">{row.band}</td>
                  <td><RangeBar min={row.low} max={row.high} p25={row.p25} p75={row.p75} median={row.mid} compact band={row.count >= 10} /></td>
                  <td className="text-right tabular-nums">{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="mt-4 divide-y divide-n-200 border-y border-n-200 md:hidden">
          {popular.map((row) => (
            <li key={row.href}><Link className="flex min-h-14 items-center justify-between gap-3 py-2 text-n-900 no-underline" href={row.href}><span className="font-semibold">{row.name}</span><span className="text-[14px] tabular-nums">{row.typical} · {row.count}</span></Link></li>
          ))}
        </ul>
      </section>
      <section className="bg-n-50">
        <div className="mx-auto grid w-full max-w-[1200px] gap-8 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-[22px] font-bold sm:text-[24px]">Check a shop quote</h2>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-[16px] leading-6">
              <li>Pick the repair and the brand.</li>
              <li>Enter the amount on the quote.</li>
              <li>See if it sits below, within, or above what owners paid.</li>
            </ol>
          </div>
          <HomeQuote repairs={repairContent.map((item) => ({ value: item.slug, label: item.name }))} brands={brandContent.map((item) => ({ value: item.slug, label: item.name }))} />
        </div>
      </section>
      <section className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 sm:py-16">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-[22px] font-bold sm:text-[24px]">Browse by brand</h2>
          <Link className="text-[14px] font-semibold text-brand-700 no-underline hover:underline" href="/brands">All brands</Link>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {brands.map((brand) => (
            <li key={brand.slug}><Link href={`/${brand.slug}`} className="flex h-12 items-center justify-between rounded-[4px] border border-n-200 bg-white px-3 text-[16px] font-semibold text-n-900 no-underline hover:bg-brand-50"><span>{brand.name}</span><span className="text-[14px] text-n-600 tabular-nums">{brand.count}</span></Link></li>
          ))}
        </ul>
      </section>
      <section className="mx-auto w-full max-w-[1200px] px-4 pb-10 sm:px-6 sm:pb-16">
        <h2 className="font-display text-[22px] font-bold sm:text-[24px]">Browse by repair</h2>
        <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {prepared.repairs.filter((repair) => repair.count >= 3).map((repair) => (
            <li key={repair.slug}><Link href={`/repairs/${repair.slug}`} className="flex min-h-12 items-center justify-between gap-3 rounded-[4px] border border-n-200 bg-white px-3 py-2 text-[16px] font-semibold text-n-900 no-underline hover:bg-brand-50"><span>{repairLabel(repair.slug, repair.name)} cost</span><span className="text-[14px] text-n-600 tabular-nums">{repair.count}</span></Link></li>
          ))}
        </ul>
        {prepared.hub.combos.length > 0 ? (
          <>
            <h2 className="mt-10 font-display text-[22px] font-bold sm:text-[24px]">Most-reported price pages</h2>
            <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {prepared.hub.combos.map((item) => (
                <li key={item.href}><Link href={item.href} className="flex min-h-12 items-center justify-between gap-3 rounded-[4px] border border-n-200 bg-white px-3 py-2 text-[16px] font-semibold text-n-900 no-underline hover:bg-brand-50"><span>{item.label} cost</span><span className="text-[14px] text-n-600 tabular-nums">{item.count}</span></Link></li>
              ))}
            </ul>
          </>
        ) : null}
        {prepared.hub.models.length > 0 ? (
          <>
            <h2 className="mt-10 font-display text-[22px] font-bold sm:text-[24px]">Prices by tractor model</h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {prepared.hub.models.map((item) => (
                <li key={item.href}><Link href={item.href} className="inline-flex h-10 items-center rounded-[4px] border border-n-300 px-3 text-[14px] font-semibold text-n-900 no-underline">{item.label} · {item.count}</Link></li>
              ))}
            </ul>
          </>
        ) : null}
      </section>
      <section className="bg-ink text-white">
        <DuotonePhoto name="field" width={1600} height={500} alt="A wheat field at the end of the day, with no machinery or maker's marks." className="h-40 w-full object-cover sm:h-52" />
        <div className="mx-auto flex w-full max-w-[1200px] flex-col items-start justify-between gap-4 px-4 py-10 sm:flex-row sm:items-center sm:px-6">
          <p className="font-display text-[22px] font-bold">Paid for a repair lately? Help the next owner. Anonymous, about a minute.</p>
          <Link href="/add" className="inline-flex h-12 items-center bg-brand-700 px-5 text-[15px] font-semibold text-white no-underline">Add what you paid</Link>
        </div>
      </section>
    </div>
  );
}

