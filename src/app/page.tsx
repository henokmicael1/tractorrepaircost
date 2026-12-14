import type { Metadata } from "next";
import Link from "next/link";
import { Gauge, Link2, ShieldCheck } from "lucide-react";
import { site } from "@/config";
import { SearchCombobox } from "@/components/search-combobox";
import { brandContent } from "../../content/brands";
import { repairContent } from "../../content/repairs";
import { money } from "@/lib/format";
import { prices } from "@/lib/assemble";
import { headlinePrices, roundStat, statPrice } from "@/lib/stats";

export const metadata: Metadata = {
  title: { absolute: `Tractor repair costs: real prices owners paid | ${site.name}` },
  description: "See what tractor owners paid for clutch, hydraulic, injector and other repairs, each with a source link. Then check if your shop quote is in the usual range.",
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const all = await prices();
  const combos = new Map<string, typeof all>();
  for (const price of all) {
    if (price.brandSlug === "unknown") continue;
    const key = `${price.brandSlug}/${price.repairSlug}`;
    const list = combos.get(key) ?? [];
    list.push(price);
    combos.set(key, list);
  }
  const popular = [...combos.entries()]
    .map(([key, rows]) => ({ key, rows, count: headlinePrices(rows).rows.length }))
    .filter((item) => item.count >= 5)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
  const brands = brandContent
    .map((brand) => ({ ...brand, count: headlinePrices(all.filter((price) => price.brandSlug === brand.slug)).rows.length }))
    .filter((brand) => brand.count >= 10);
  const repairCount = new Set(all.map((price) => price.repairSlug)).size;
  const example = popular.find((item) => item.key.startsWith("kubota/clutch")) ?? popular[0];
  const searchItems = [
    ...repairContent.map((repair) => ({ kind: "repair" as const, label: repair.name, href: `/repairs/${repair.slug}`, aliases: repair.aliases })),
    ...brandContent.map((brand) => ({ kind: "brand" as const, label: brand.name, href: `/${brand.slug}`, aliases: [] })),
  ];
  const exampleValues = example ? headlinePrices(example.rows).rows.map(statPrice).sort((a, b) => a - b) : [];
  const exampleMid = exampleValues[Math.floor((exampleValues.length - 1) / 2)] ?? 0;

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: site.name,
            url: `https://${site.domain}`,
            potentialAction: { "@type": "SearchAction", target: `https://${site.domain}/repairs?q={q}`, "query-input": "required name=q" },
          }),
        }}
      />
      <div className="lg:grid lg:grid-cols-2 lg:gap-12">
        <div>
          <h1 className="font-serif text-[32px] font-bold leading-[38px] lg:text-[44px] lg:leading-[50px]">What should that tractor repair cost?</h1>
          <p className="mt-4 max-w-prose text-[18px] leading-7">See what owners really paid. Every price links to where it came from.</p>
          <div className="mt-6">
            <SearchCombobox items={searchItems} />
            <Link href="/repairs" className="mt-3 flex min-h-[52px] items-center justify-center rounded-[12px] bg-rust text-[18px] font-semibold text-white no-underline sm:inline-flex sm:px-6">Search</Link>
          </div>
          <Link href="/check" className="mt-4 flex min-h-[52px] items-center justify-center gap-2 rounded-[12px] border-2 border-line-strong text-[18px] font-semibold no-underline sm:inline-flex sm:px-5">
            I have a quote to check
          </Link>
        </div>
        {example ? (
          <aside className="mt-10 border border-line bg-card p-5 lg:mt-0">
            <p className="text-[16px] font-semibold">Example</p>
            <h2 className="mt-2 font-serif text-[24px] font-semibold">{example.rows[0]?.brand} {example.rows[0]?.repair.toLowerCase()}</h2>
            <p className="nums mt-3 font-serif text-[56px] font-bold leading-none">{money(roundStat(exampleMid))}</p>
            <p className="mt-2 text-[16px] text-muted">{example.count} prices</p>
            <Link className="mt-4 inline-flex min-h-12 items-center text-field underline" href={`/${example.key}`}>See this page</Link>
          </aside>
        ) : null}
      </div>
      {popular.length > 0 ? (
        <section className="mt-16">
          <h2 className="font-serif text-[24px] font-semibold">Popular repairs</h2>
          <ul className="mt-4 grid gap-3 lg:grid-cols-3">
            {popular.map((item) => (
              <li key={item.key}>
                <Link href={`/${item.key}`} className="block min-h-[88px] border border-line bg-card p-4 text-ink no-underline">
                  <span className="block text-[20px] font-semibold">{item.rows[0]?.brand} {item.rows[0]?.repair.toLowerCase()}</span>
                  <span className="mt-1 block text-[16px] text-muted">{item.count} prices · typical {money(roundStat(headlinePrices(item.rows).rows.map(statPrice).sort((a, b) => a - b)[Math.floor((item.count - 1) / 2)] ?? 0))}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link className="mt-4 inline-flex min-h-12 items-center text-field underline" href="/repairs">See all repairs</Link>
        </section>
      ) : null}
      {brands.length > 0 ? (
        <section className="mt-16">
          <h2 className="font-serif text-[24px] font-semibold">Browse by brand</h2>
          <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {brands.map((brand) => (
              <li key={brand.slug}>
                <Link href={`/${brand.slug}`} className="block min-h-[88px] border border-line bg-card p-4 text-ink no-underline">
                  <span className="block text-[20px] font-semibold">{brand.name}</span>
                  <span className="mt-1 block text-[16px] text-muted">{brand.count} prices</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className="mt-16 grid gap-4 md:grid-cols-3">
        <p className="flex items-start gap-2 text-[18px] leading-7"><Link2 aria-hidden /> Every price links to where it came from</p>
        <p className="flex items-start gap-2 text-[18px] leading-7"><ShieldCheck aria-hidden /> Invoice photos earn a Verified badge</p>
        <p className="flex items-start gap-2 text-[18px] leading-7"><Gauge aria-hidden /> We show how many prices are behind each number</p>
      </section>
      <p className="mt-4 text-[18px]">{all.length} prices · {repairCount} repairs · every price has its source. <Link className="text-field underline" href="/methodology">How we get these prices</Link></p>
      <section className="mt-16 bg-soil p-5">
        <h2 className="font-serif text-[24px] font-semibold">Paid for a repair lately?</h2>
        <p className="mt-2 max-w-prose text-[18px] leading-7">Help the next owner. It takes about a minute and you can stay anonymous.</p>
        <Link href="/add" className="mt-4 flex min-h-[52px] items-center justify-center rounded-[12px] border-2 border-line-strong bg-card text-[18px] font-semibold no-underline sm:inline-flex sm:px-5">Add what you paid</Link>
      </section>
    </div>
  );
}
