import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { site, siteOrigin } from "@/config";
import { HeroListCard, LandingHero, StatsStrip, TableKey } from "@/components/landing-hero";
import { PriceList } from "@/components/price-list";
import { brandContentBySlug } from "../../../../../content/brands";
import { guideBySlug } from "../../../../../content/guides";
import { money, pricesWord } from "@/lib/format";
import { getAllPrices } from "@/lib/catalog";
import type { PriceRecord } from "@/lib/normalize";
import { brandModels, yearSpan } from "@/lib/models";
import { costDescription, costTitle, dataLastModified, isCatchAllRepair, priceDataset, repairLabel, repairPhrase, seoStats, socialImages } from "@/lib/seo";
import { hasModelPage, modelPageRows } from "@/lib/slugs";
import { headlinePrices, median, roundStat, statPrice } from "@/lib/stats";

function joinList(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
}

type Group = { slug: string; label: string; phrase: string; rows: PriceRecord[]; whole: PriceRecord[]; values: number[] };

function groupsFor(rows: PriceRecord[]): Group[] {
  const map = new Map<string, PriceRecord[]>();
  for (const row of rows) {
    const list = map.get(row.repairSlug);
    if (list) list.push(row);
    else map.set(row.repairSlug, [row]);
  }
  return [...map.entries()]
    .map(([slug, set]) => {
      const whole = headlinePrices(set).rows;
      return { slug, label: repairLabel(slug, set[0]?.repair ?? slug), phrase: repairPhrase(slug, set[0]?.repair ?? slug), rows: set, whole, values: whole.map(statPrice).sort((a, b) => a - b) };
    })
    .sort((a, b) => Number(isCatchAllRepair(a.slug)) - Number(isCatchAllRepair(b.slug)) || b.whole.length - a.whole.length || b.rows.length - a.rows.length || a.label.localeCompare(b.label));
}

/** Plain summary of one repair's whole-job prices: typical once there are 5, otherwise the real range. */
function groupSummary(group: Group): { short: string | null; line: string } {
  const values = group.values;
  if (values.length === 0) return { short: null, line: "Parts or labor prices only, no whole-job price yet." };
  const low = values[0] ?? 0;
  const high = values[values.length - 1] ?? 0;
  if (values.length >= 5) {
    const typical = money(roundStat(median(values)));
    return { short: typical, line: "Typical " + typical + " from " + values.length + " whole-job prices, ranging " + money(low) + "–" + money(high) + "." };
  }
  if (values.length === 1) return { short: money(low), line: "One whole-job price: " + money(low) + "." };
  return { short: money(low) + "–" + money(high), line: money(low) + "–" + money(high) + " from " + values.length + " whole-job prices. Too few for a typical price yet (we wait for 5)." };
}

export async function generateMetadata({ params }: { params: Promise<{ brand: string; model: string }> }): Promise<Metadata> {
  const { brand, model } = await params;
  const all = await getAllPrices();
  const rows = modelPageRows(all, brand, model);
  if (!rows[0] || !hasModelPage(all, brand, model)) return { title: "Page not found", robots: { index: false, follow: true } };
  const name = rows[0].brand + " " + rows[0].model;
  const stats = seoStats(rows);
  const title = costTitle(name + " Repair", stats);
  const description = costDescription(name + " repairs", stats);
  const path = "/" + brand + "/model/" + model;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    robots: { index: true, follow: true },
    openGraph: { type: "website", siteName: site.name, images: socialImages, title, description, url: siteOrigin + path },
    twitter: { card: "summary_large_image", images: ["/og.png"], title, description },
  };
}

export default async function ModelPage({ params }: { params: Promise<{ brand: string; model: string }> }) {
  const { brand, model } = await params;
  const all = await getAllPrices();
  const rows = modelPageRows(all, brand, model);
  if (rows.length === 0) notFound();
  // Thin models (fewer than 3 whole-job prices) have no page of their own: send people to the brand page.
  if (!hasModelPage(all, brand, model)) permanentRedirect("/" + brand);
  const sample = rows[0] as PriceRecord;
  const brandName = sample.brand;
  const name = brandName + " " + (sample.model ?? model);
  const info = brandContentBySlug(brand);
  const stats = seoStats(rows);
  const groups = groupsFor(rows);
  const priced = groups.filter((group) => group.whole.length > 0 && !isCatchAllRepair(group.slug));
  const names = priced.map((group) => group.phrase);
  const path = "/" + brand + "/model/" + model;
  const years = yearSpan(stats.yearMin, stats.yearMax);
  const allYears = rows.map((row) => row.year).filter((year): year is number => typeof year === "number");
  const rowYears = yearSpan(allYears.length ? Math.min(...allYears) : null, allYears.length ? Math.max(...allYears) : null);
  const kinds = stats.quoted === 0 ? "all paid" : stats.paid === 0 ? "all quotes" : stats.paid + " paid, " + stats.quoted + " quoted";
  const answer = stats.low === stats.high
    ? "Whole jobs on the " + name + ": " + money(stats.low) + "."
    : "Whole jobs on the " + name + " ran " + money(stats.low) + "–" + money(stats.high) + ".";
  const sub = "From " + stats.count + " real whole-job prices (" + kinds + (years ? ", " + years : "") + ")" + (names.length ? ", covering " + joinList(names.slice(0, 4)) + (names.length > 4 ? " and more" : "") : "") + ". Every price links to the post it came from.";
  const brandHeadline = new Map<string, number>();
  const repairHeadline = new Map<string, number>();
  for (const price of headlinePrices(all).rows) {
    repairHeadline.set(price.repairSlug, (repairHeadline.get(price.repairSlug) ?? 0) + 1);
    if (price.brandSlug === brand) brandHeadline.set(price.repairSlug, (brandHeadline.get(price.repairSlug) ?? 0) + 1);
  }
  const others = brandModels(all, brand).filter((item) => item.slug !== model).slice(0, 8);
  const topRepair = priced[0]?.slug;
  const crumbs = [{ href: "/", label: "Home" }, { href: "/" + brand, label: brandName }, { href: "/" + brand + "/models", label: "Models" }, { label: sample.model ?? model }];
  const dataset = priceDataset({ origin: siteOrigin, path, name: name + " repair costs: prices owners paid", description: answer + " " + sub, stats, keywords: [(name + " repair cost").toLowerCase(), "tractor repair cost"], modified: dataLastModified() });
  const picker = groups.filter((group) => !isCatchAllRepair(group.slug) || group.whole.length > 0).slice(0, 6).map((group) => {
    const summary = groupSummary(group);
    return { href: "#" + group.slug, label: group.label, note: group.whole.length ? pricesWord(group.whole.length) + " for the whole job" : "Parts or labor only", value: summary.short };
  });
  const nextSteps = [
    { href: "/check?brand=" + brand + (topRepair ? "&repair=" + topRepair : ""), title: "Check your quote", text: "See if a shop's number is low, typical or high." },
    { href: "/repair-or-replace?brand=" + brand, title: "Repair or replace?", text: "Weigh a big quote against what the tractor is worth." },
    { href: "/add?brand=" + brand, title: "Add what you paid", text: "Anonymous, about a minute. It helps the next owner." },
    { href: "/" + brand, title: "All " + brandName + " repair costs", text: "Every repair we have for " + brandName + ", all models." },
  ];
  return (
    <div>
      <LandingHero
        crumbs={crumbs}
        crumbExtra={[dataset]}
        eyebrow={name + " · real repair prices"}
        title={name + " Repair Costs"}
        answer={answer}
        sub={sub}
        chips={[{ href: nextSteps[0]?.href ?? "/check", label: "Check my quote", strong: true }, { href: "#prices", label: "See every price" }, { href: "/" + brand + "/models", label: "Other " + brandName + " models" }]}
        aside={picker.length ? <HeroListCard title="Prices by repair" rows={picker} footer="Typical is the middle price, shown once a repair has 5 whole-job prices. Before that we show the real range." /> : undefined}
      />
      <StatsStrip items={[
        { value: String(stats.count), label: "Whole-job prices" },
        { value: String(rows.length), label: "All prices, incl. parts" },
        { value: rowYears ?? "-", label: "Years of prices" },
        { label: "Every price links to its source", icon: "link" },
      ]} />
      <div className="shell after-hero">
        <h2 id="prices" className="scroll-mt-24 font-display text-[22px] font-bold sm:text-[24px]">{name} prices by repair</h2>
        <TableKey><strong>Paid</strong> means an owner paid it; <strong>quoted</strong> means a shop quoted it. <strong>When</strong> is the year the price was shared. Parts-only and labor-only prices are listed separately and never count toward the range.</TableKey>
        {info ? <p className="mt-3 text-[15px] text-n-700">Looking for specs? <a className="font-semibold text-brand-700 underline" href={info.tractorDataUrl} target="_blank" rel="noopener noreferrer">{brandName} tractors on TractorData ↗</a></p> : null}
        {groups.map((group) => {
          const summary = groupSummary(group);
          const whole = group.rows.filter((row) => row.priceType === "total");
          const partial = group.rows.filter((row) => row.priceType !== "total");
          const brandCount = brandHeadline.get(group.slug) ?? 0;
          const guide = guideBySlug(group.slug);
          const showGuide = guide && (repairHeadline.get(group.slug) ?? 0) >= 3;
          return (
            <section key={group.slug} id={group.slug} className="mt-10 scroll-mt-24" data-model-group="">
              <h3 className="font-display text-[20px] font-bold sm:text-[22px]">{name} {group.label.toLowerCase()}</h3>
              <p className="mt-1 text-[16px] leading-6 text-n-700">{summary.line}</p>
              {whole.length > 0 ? <PriceList rows={whole} linkModels={false} /> : null}
              {partial.length > 0 ? (
                <>
                  <h4 className="mt-4 text-[15px] font-semibold text-n-700">Parts or labor only ({partial.length})</h4>
                  <PriceList rows={partial} linkModels={false} />
                </>
              ) : null}
              {(brandCount >= 3 && !isCatchAllRepair(group.slug)) || showGuide ? (
                <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[15px]">
                  {brandCount >= 3 && !isCatchAllRepair(group.slug) ? <li><Link prefetch={false} className="inline-flex min-h-11 items-center font-semibold text-brand-700 underline" href={"/" + brand + "/" + group.slug}>All {brandName} {group.label.toLowerCase()} prices ({brandCount})</Link></li> : null}
                  {showGuide ? <li><Link prefetch={false} className="inline-flex min-h-11 items-center font-semibold text-brand-700 underline" href={"/guides/" + group.slug}>{group.label} guide</Link></li> : null}
                </ul>
              ) : null}
            </section>
          );
        })}
        <section className="mt-10" aria-label="What to do next">
          <h2 className="font-display text-[22px] font-bold">What to do next</h2>
          <ul className="mt-3 grid gap-3 min-[640px]:grid-cols-2">
            {nextSteps.map((step) => (
              <li key={step.href}>
                <Link prefetch={false} href={step.href} className="flex h-full min-h-[76px] flex-col justify-center rounded-[6px] border border-n-200 bg-white px-4 py-3 text-n-900 no-underline hover:border-brand-600 hover:bg-brand-50">
                  <span className="font-semibold">{step.title} →</span>
                  <span className="mt-0.5 text-[14px] leading-5 text-n-600">{step.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        {others.length > 0 ? (
          <section className="mt-10">
            <h2 className="font-display text-[22px] font-bold">Other {brandName} models</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {others.map((item) => (
                <li key={item.slug}><Link prefetch={false} className="inline-flex min-h-11 items-center rounded-[4px] border border-n-300 px-3 text-[14px] font-semibold text-n-900 no-underline hover:bg-n-50" href={item.href}>{brandName} {item.model} · {pricesWord(item.whole)}</Link></li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}
