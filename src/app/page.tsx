import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CircleDot, Droplets, Gauge, Link2, ShieldCheck, Tractor, UserRound, Wrench } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { site } from "@/config";
import { SearchCombobox } from "@/components/search-combobox";
import { RangeBar } from "@/components/range-bar";
import { brandContent } from "../../content/brands";
import { repairContent } from "../../content/repairs";
import { money } from "@/lib/format";
import { getAllPrices } from "@/lib/catalog";
import { headlinePrices, median, roundStat, statPrice } from "@/lib/stats";
import type { PriceRecord } from "@/lib/normalize";

export const metadata: Metadata = {
  title: { absolute: `Tractor repair costs: real prices owners paid | ${site.name}` },
  description: "See what tractor owners paid for clutch, hydraulic, injector and other repairs, each with a source link. Then check if your shop quote is in the usual range.",
  alternates: { canonical: "/" },
};

const chips: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/kubota/clutch-replacement", label: "Kubota clutch", icon: CircleDot },
  { href: "/repairs/hydraulic-cylinder-reseal", label: "Hydraulic reseal", icon: Droplets },
  { href: "/repairs/hydrostatic-transmission", label: "HST", icon: Gauge },
];

function repairIcon(slug: string): LucideIcon {
  if (slug.includes("clutch")) return CircleDot;
  if (slug.includes("hydraulic") || slug.includes("loader")) return Droplets;
  if (slug.includes("hydrostatic") || slug.includes("transmission")) return Gauge;
  return Wrench;
}

export default async function HomePage() {
  const all = await getAllPrices();
  const combos = new Map<string, PriceRecord[]>();
  for (const price of all) {
    if (price.brandSlug === "unknown") continue;
    const key = `${price.brandSlug}/${price.repairSlug}`;
    const list = combos.get(key) ?? [];
    list.push(price);
    combos.set(key, list);
  }
  const popular = [...combos.entries()]
    .map(([key, rows]) => {
      const head = headlinePrices(rows).rows;
      const values = head.map(statPrice).sort((a, b) => a - b);
      return { key, rows, head, count: head.length, values, low: values[0] ?? 0, high: values[values.length - 1] ?? 0, mid: values.length ? median(values) : 0 };
    })
    .filter((item) => item.count >= 5)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
  const brandCount = new Set(all.filter((price) => price.brandSlug !== "unknown").map((price) => price.brandSlug)).size;
  const brands = brandContent
    .map((brand) => ({ ...brand, count: headlinePrices(all.filter((price) => price.brandSlug === brand.slug)).rows.length }))
    .filter((brand) => brand.count >= 10);
  const repairCount = new Set(all.map((price) => price.repairSlug)).size;
  const example = popular.find((item) => item.key.startsWith("kubota/clutch")) ?? popular[0];
  const searchItems = [
    ...repairContent.map((repair) => ({ kind: "repair" as const, label: repair.name, href: `/repairs/${repair.slug}`, aliases: repair.aliases })),
    ...brandContent.map((brand) => ({ kind: "brand" as const, label: brand.name, href: `/${brand.slug}`, aliases: [] })),
  ];
  const paid = example?.head.filter((price) => price.kind === "paid").length ?? 0;
  const quoted = example?.head.filter((price) => price.kind === "quoted").length ?? 0;
  const verified = example?.head.some((price) => price.verified) ?? false;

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
      <section className="relative -mx-4 overflow-hidden bg-[radial-gradient(ellipse_at_top_right,#dcfce7_0%,transparent_58%)] px-4 pb-12 pt-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <HeroField />
        <div className="relative min-[1100px]:grid min-[1100px]:grid-cols-2 min-[1100px]:items-start min-[1100px]:gap-12">
          <div>
            <h1 className="max-w-[16ch] font-display text-[36px] font-semibold leading-[42px] tracking-tight min-[1100px]:text-[52px] min-[1100px]:leading-[58px]">What should that tractor repair cost?</h1>
            <p className="mt-4 max-w-prose text-[18px] leading-7 text-muted">See what owners really paid. Every price links to where it came from.</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="min-w-0 flex-1">
                <SearchCombobox items={searchItems} />
              </div>
              <Link href="/check" className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-rust px-5 text-[18px] font-semibold text-white no-underline shadow-card transition duration-150 hover:bg-rust-dark">
                Check my quote
              </Link>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {chips.map((chip) => (
                <Link key={chip.href} href={chip.href} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-4 text-[16px] font-semibold text-ink no-underline shadow-card ring-1 ring-line transition duration-150 hover:-translate-y-0.5 hover:ring-field">
                  <chip.icon size={18} className="text-field" aria-hidden />
                  {chip.label}
                </Link>
              ))}
            </div>
          </div>
          {example ? (
            <aside className="panel relative mt-8 p-6 min-[1100px]:mt-0">
              <div className="flex items-start gap-3">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-field-tint text-field">
                  <CircleDot size={22} aria-hidden />
                </span>
                <div>
                  <p className="text-[16px] font-semibold text-muted">Example</p>
                  <h2 className="font-display text-[24px] font-semibold leading-8 tracking-tight">{example.rows[0]?.brand} {example.rows[0]?.repair.toLowerCase()}</h2>
                </div>
              </div>
              <p className="nums mt-4 font-display text-[56px] font-semibold leading-none tracking-tight">{money(roundStat(example.mid))}</p>
              <div className="mt-2">
                <RangeBar dots={example.head.map((price) => ({ value: statPrice(price), kind: price.kind === "quoted" ? "quoted" : "paid" }))} median={example.mid} band={example.count >= 10} />
              </div>
              <p className="mt-3 text-[16px] leading-6">Based on {example.count} real prices · {paid} paid, {quoted} quoted</p>
              {verified ? <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-field px-3 py-1 text-[16px] text-white"><ShieldCheck size={18} aria-hidden /> Verified</p> : null}
              <Link href={`/${example.key}`} className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-xl bg-field px-4 text-[16px] font-semibold text-white no-underline transition duration-150 hover:bg-field-dark">
                See all {example.count} prices <ArrowRight size={18} aria-hidden />
              </Link>
            </aside>
          ) : null}
        </div>
      </section>

      <section className="relative -mx-4 bg-white px-4 py-12 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <h2 className="font-display text-[28px] font-semibold tracking-tight">The numbers behind the site</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 min-[1100px]:grid-cols-4">
          <Stat icon={Wrench} value={String(all.length)} label="Real prices, each with a source" />
          <Stat icon={Tractor} value={String(brandCount)} label="Brands with prices" />
          <Stat icon={Gauge} value={String(repairCount)} label="Repairs people looked up" />
          <Stat icon={UserRound} value="Anonymous" label="No sign-up to look up a price or share one." />
        </ul>
        <p className="mt-4 flex items-center gap-2 text-[16px] text-muted"><Link2 size={18} className="text-field" aria-hidden /> Every price links to its source. <Link className="text-field underline" href="/methodology">How we get these prices</Link></p>
      </section>

      {popular.length > 0 ? (
        <section className="mt-4">
          <h2 className="font-display text-[28px] font-semibold tracking-tight">Popular repairs</h2>
          <ul className="mt-6 grid gap-4 lg:grid-cols-3">
            {popular.map((item) => {
              const Icon = repairIcon(item.rows[0]?.repairSlug ?? "");
              return (
                <li key={item.key}>
                  <Link href={`/${item.key}`} className="tile group flex h-full flex-col p-5 text-ink no-underline">
                    <span className="inline-flex size-10 items-center justify-center rounded-xl bg-field-tint text-field">
                      <Icon size={22} aria-hidden />
                    </span>
                    <span className="mt-4 block text-[20px] font-semibold leading-7">{item.rows[0]?.brand} {item.rows[0]?.repair.toLowerCase()}</span>
                    <span className="nums mt-2 block font-display text-[32px] font-semibold tracking-tight">{money(roundStat(item.mid))}</span>
                    <span className="mt-1 block text-[16px] text-muted">{item.count} prices · {money(item.low)} to {money(item.high)}</span>
                    <span className="mt-4 inline-flex items-center gap-1 font-semibold text-field">See prices <ArrowRight size={18} className="transition duration-150 group-hover:translate-x-1" aria-hidden /></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {brands.length > 0 ? (
        <section className="relative -mx-4 mt-12 bg-soil px-4 py-12 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <h2 className="font-display text-[28px] font-semibold tracking-tight">Browse by brand</h2>
          <ul className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {brands.map((brand) => (
              <li key={brand.slug}>
                <Link href={`/${brand.slug}`} className="tile group flex h-full flex-col p-5 text-ink no-underline">
                  <span className="text-[20px] font-semibold">{brand.name}</span>
                  <span className="mt-1 text-[16px] text-muted">{brand.count} prices</span>
                  <span className="mt-4 inline-flex items-center gap-1 font-semibold text-field">See repairs <ArrowRight size={18} className="transition duration-150 group-hover:translate-x-1" aria-hidden /></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-12 rounded-2xl bg-field-tint p-6 sm:p-8">
        <h2 className="font-display text-[28px] font-semibold tracking-tight">Paid for a repair lately?</h2>
        <p className="mt-2 max-w-prose text-[18px] leading-7">Help the next owner. It takes about a minute and you can stay anonymous.</p>
        <Link href="/add" className="mt-4 inline-flex min-h-[52px] items-center justify-center rounded-xl bg-rust px-5 text-[18px] font-semibold text-white no-underline transition duration-150 hover:bg-rust-dark">Add what you paid</Link>
      </section>
    </div>
  );
}

function Stat({ icon: Icon, value, label }: { icon: LucideIcon; value: string; label: string }) {
  return (
    <li className="panel p-5">
      <span className="inline-flex size-10 items-center justify-center rounded-xl bg-field-tint text-field"><Icon size={22} aria-hidden /></span>
      <p className="nums mt-4 font-display text-[32px] font-semibold tracking-tight">{value}</p>
      <p className="mt-1 text-[16px] leading-6 text-muted">{label}</p>
    </li>
  );
}

function HeroField() {
  return (
    <svg className="pointer-events-none absolute -right-6 bottom-0 hidden h-56 w-72 text-field min-[1100px]:block" viewBox="0 0 280 200" aria-hidden>
      <path d="M0 150c40-20 80-8 120-18s80-6 160 10v58H0z" fill="currentColor" opacity="0.08" />
      <g fill="currentColor" opacity="0.16">
        <rect x="78" y="78" width="86" height="36" rx="6" />
        <rect x="150" y="88" width="48" height="18" rx="4" />
        <circle cx="108" cy="128" r="18" />
        <circle cx="108" cy="128" r="7" fill="#F7F8F6" />
        <circle cx="176" cy="124" r="12" />
        <circle cx="176" cy="124" r="5" fill="#F7F8F6" />
        <rect x="96" y="58" width="28" height="22" rx="3" />
      </g>
    </svg>
  );
}
