import Link from "next/link";
import { LandingHero, StatsStrip, type HeroChip, type StripItem } from "./landing-hero";
import type { RepairContent } from "../../content/repairs";
import { repairFaqs } from "../../content/repairs";
import { siteOrigin } from "@/config";
import { costFaqs, costIntro, dataLastModified, jsonLd, priceDataset, repairLabel, repairPhrase, seoStats } from "@/lib/seo";
import { Accordion, AccordionItem } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { guideBySlug } from "../../content/guides";
import { CheckBar } from "./check-bar";
import { Helpful } from "./helpful";
import { CopyList } from "./copy-list";
import { FilterToolbar } from "./filter-toolbar";
import { PriceList } from "./price-list";
import { RangeBar } from "./range-bar";
import { money } from "@/lib/format";
import { bundledModelPages } from "@/lib/catalog";
import { modelHref } from "@/lib/slugs";
import type { PriceRecord } from "@/lib/normalize";
import { monthYear } from "@/lib/present";
import { headlinePrices, median, percentile, roundStat, statPrice, tierFor } from "@/lib/stats";

export function RepairScreen({
  crumbs,
  title,
  repairName,
  repairSlug,
  brandSlug,
  brandName,
  prices,
  content,
  allBrand,
  siblings,
  query,
  checkHref,
  addHref,
  tractorDataUrl,
}: {
  crumbs: { href?: string; label: string }[];
  title: string;
  repairName: string;
  repairSlug: string;
  brandSlug?: string;
  brandName?: string;
  prices: PriceRecord[];
  content: RepairContent | null;
  allBrand: { href: string; count: number; low: number; high: number } | null;
  siblings: { href: string; name: string; count: number; typical: string | null }[];
  query: { paid?: string; quoted?: string; since?: string; by?: string; sort?: string };
  checkHref: string;
  addHref: string;
  tractorDataUrl: string | null;
}) {
  const headline = headlinePrices(prices).rows;
  const tier = tierFor(headline.length);
  const values = headline.map(statPrice).sort((a, b) => a - b);
  const low = values[0] ?? 0;
  const high = values[values.length - 1] ?? 0;
  const mid = values.length ? median(values) : 0;
  const p25 = values.length ? percentile(values, 0.25) : 0;
  const p75 = values.length ? percentile(values, 0.75) : 0;
  const typical = roundStat(mid);
  const newest = [...prices].sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || (b.month ?? 0) - (a.month ?? 0))[0];
  const parts = prices.filter((price) => price.priceType === "parts");
  const labor = prices.filter((price) => price.priceType === "labor");
  const visible = prices.filter((price) => price.priceType === "total");
  const paidCount = headline.filter((price) => price.kind === "paid").length;
  const quotedCount = headline.filter((price) => price.kind === "quoted").length;
  const label = repairLabel(repairSlug, repairName);
  const subject = `${brandName ?? "Tractor"} ${label}`;
  const phrase = `${brandName ?? "tractor"} ${repairPhrase(repairSlug, repairName)}`;
  const thin = headline.length < 5;
  const stats = seoStats(prices);
  const intro = costIntro(phrase, stats);
  const dataFaqs = costFaqs(phrase, stats);
  const pagePath = brandSlug ? `/${brandSlug}/${repairSlug}` : `/repairs/${repairSlug}`;
  // The breadcrumb trail in LandingHero already outputs the BreadcrumbList markup.
  const graphs: object[] = [];
  if (stats.count >= 3) {
    graphs.push(priceDataset({
      origin: siteOrigin,
      path: pagePath,
      name: `${title}: prices owners paid`,
      description: intro,
      stats,
      keywords: [title.toLowerCase(), `${phrase} price`, "tractor repair cost"],
      modified: dataLastModified(),
    }));
  }
  if (dataFaqs.length > 0) {
    graphs.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: dataFaqs.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })),
    });
  }
  const models = modelCards(prices);
  const ask = content?.askTheShop ?? ["What is included?", "Are the parts new or rebuilt?", "How many hours of labor?"];

  const guide = guideBySlug(repairSlug);
  const paidQuoted = paidCount + " paid, " + quotedCount + " quoted";
  const answerLine = headline.length === 0
    ? "No whole-job prices yet."
    : thin
      ? "Only " + (headline.length === 1 ? "1 price" : headline.length + " prices") + " so far: " + (low === high ? money(low) : money(low) + "–" + money(high)) + "."
      : "Most owners paid " + money(roundStat(p25)) + "–" + money(roundStat(p75)) + ".";
  const subLine = headline.length === 0
    ? "Nobody has shared one yet. If you paid for this job, adding your price helps the next owner."
    : thin
      ? "Not enough for a typical price yet (we wait for 5). Each price is listed below with its source (" + paidQuoted + ")."
      : "Typical price " + money(typical) + ", from " + headline.length + " real prices (" + paidQuoted + "). Half paid more than the typical price, half paid less.";
  const chips: HeroChip[] = [
    { href: checkHref, label: "Check my quote", strong: true },
    ...(visible.length > 0 ? [{ href: "#prices", label: visible.length === 1 ? "See 1 price" : "See all " + visible.length + " prices" }] : []),
    ...(guide ? [{ href: "/guides/" + repairSlug, label: "Read the guide" }] : []),
    { href: addHref, label: "Add what you paid" },
  ];
  const strip: StripItem[] = [
    { value: String(headline.length), label: headline.length === 1 ? "Real price" : "Real prices" },
    stats.dealer && stats.independent && stats.dealer.count >= 3 && stats.independent.count >= 3
      ? { value: money(stats.dealer.median) + " / " + money(stats.independent.median), label: "Dealer / independent typical" }
      : { value: newest ? monthYear(newest.year, newest.month) ?? "-" : "-", label: "Newest price" },
    { label: "Every price links to its source", icon: "link" },
    { label: "How we collect prices", icon: "check", href: "/methodology" },
  ];
  const nextSteps = [
    { href: checkHref, title: "Check your quote", text: "See if a shop's number is low, typical or high." },
    { href: addHref, title: "Add what you paid", text: "Anonymous, about a minute. It helps the next owner." },
    { href: "/repair-or-replace?repair=" + repairSlug + (brandSlug ? "&brand=" + brandSlug : ""), title: "Repair or replace?", text: "Weigh a big quote against what your tractor is worth." },
    ...(guide ? [{ href: "/guides/" + repairSlug, title: "Read the plain-English guide", text: "Signs, what changes the price, what to ask the shop." }] : []),
    ...(brandSlug ? [{ href: "/repairs/" + repairSlug, title: label + " on all brands", text: "Compare with other makes." }] : [{ href: "/repairs", title: "Other repairs", text: "Prices for every repair we track." }]),
  ];
  const summaryCard = (
    <section id="price-summary" className="rounded-[8px] border border-white/15 bg-white p-4 text-n-900 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">{thin ? "Not enough data yet" : tier === "typical" ? "Typical price" : "Early estimate"}</p>
        <Badge tone={thin ? "thin" : tier === "typical" ? "typical" : "early"}>{thin ? (headline.length === 1 ? "1 price" : headline.length + " prices") : (tier === "typical" ? "Typical" : "Early estimate") + " · " + headline.length + " prices"}</Badge>
      </div>
      {thin ? (
        <p className="mt-2 font-display text-[26px] leading-tight font-extrabold">{headline.length ? (low === high ? money(low) : money(low) + "–" + money(high)) : "No prices yet"}</p>
      ) : (
        <>
          <p className="mt-2 font-display text-[44px] leading-none font-extrabold tabular-nums sm:text-[48px]">{money(typical)}</p>
          <p className="mt-1 text-[16px]">Most owners paid {money(roundStat(p25))}–{money(roundStat(p75))}</p>
        </>
      )}
      {values.length > 1 ? (
        <div className="mt-1">
          <RangeBar min={low} max={high} p25={p25} p75={p75} median={mid} prices={headline.map((price) => ({ value: statPrice(price), kind: price.kind === "quoted" ? "quoted" as const : "paid" as const, label: "" }))} band={!thin && headline.length >= 5} />
        </div>
      ) : null}
      {values.length > 1 ? <p className="mt-2 text-[13px] leading-5 text-n-600">Each tick is one price, lowest on the left. Paid ticks are solid, quoted ticks are open.{!thin ? " The dark band is where most prices fall." : ""}</p> : null}
      {thin ? <Button asChild className="mt-4 w-full"><Link href={addHref}>Add a price</Link></Button> : null}
    </section>
  );

  return (
    <article className="pb-20 min-[1100px]:pb-8">
      {graphs.length > 0 ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(graphs) }} /> : null}
      <LandingHero
        crumbs={crumbs}
        eyebrow={brandName ? brandName + " · real repair prices" : "All brands · real repair prices"}
        title={title}
        answer={answerLine}
        sub={subLine}
        chips={chips}
        aside={summaryCard}
      />
      <StatsStrip items={strip} />
      <div className="mx-auto w-full max-w-[1200px] px-4 pt-8 sm:px-6 min-[1100px]:grid min-[1100px]:grid-cols-12 min-[1100px]:gap-8">
        <div className="min-w-0 min-[1100px]:col-span-8">
          {thin && allBrand ? (
            <p className="mb-4 rounded-[4px] border border-n-200 bg-n-50 p-3 text-[16px] leading-6">Few prices here yet. For a wider view, see <Link className="font-semibold text-brand-700 underline" href={allBrand.href}>this repair on all brands</Link>: {allBrand.count} prices, {money(allBrand.low)}–{money(allBrand.high)}.</p>
          ) : null}
          {visible.length > 0 ? (
            <>
          <h2 id="prices" className="scroll-mt-24 font-display text-[22px] font-bold min-[1100px]:text-[24px]">Every price we have ({visible.length})</h2>
          <FilterToolbar
            paid={query.paid === "1"}
            quoted={query.quoted === "1"}
            since={query.since === "2021"}
            by={query.by ?? ""}
            sort={query.sort ?? "new"}
            counts={{ all: visible.length, paid: visible.filter((price) => price.kind === "paid").length, quoted: visible.filter((price) => price.kind === "quoted").length }}
          />
          <PriceList rows={visible} showBrand={!brandSlug} />
            </>
          ) : null}
          {parts.length + labor.length > 0 ? (
            <Accordion className="mt-4">
              {parts.length > 0 ? <AccordionItem value="parts" title={`Parts only (${parts.length})`}><PriceList rows={parts} showBrand={!brandSlug} /></AccordionItem> : null}
              {labor.length > 0 ? <AccordionItem value="labor" title={`Labor only (${labor.length})`}><PriceList rows={labor} showBrand={!brandSlug} /></AccordionItem> : null}
            </Accordion>
          ) : null}
          <section className="mt-8" aria-label="What to do next">
            <h2 className="font-display text-[22px] font-bold">What to do next</h2>
            <ul className="mt-3 grid gap-3 min-[640px]:grid-cols-2">
              {nextSteps.map((step) => (
                <li key={step.href}>
                  <Link href={step.href} className="flex h-full min-h-[76px] flex-col justify-center rounded-[6px] border border-n-200 bg-white px-4 py-3 text-n-900 no-underline hover:border-brand-600 hover:bg-brand-50">
                    <span className="font-semibold">{step.title} →</span>
                    <span className="mt-0.5 text-[14px] leading-5 text-n-600">{step.text}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          {intro ? (
            <section className="mt-8">
              <h2 className="font-display text-[22px] font-bold">These prices in plain words</h2>
              <p className="mt-2 max-w-[68ch] text-[16px] leading-7 text-n-700">{intro}{newest ? " Newest price: " + (monthYear(newest.year, newest.month) ?? "") + "." : ""} Every price above links to its source. <Link className="font-semibold text-brand-700 underline" href="/methodology">How we collect and check prices</Link>.</p>
            </section>
          ) : null}
          <div className="mt-8 grid gap-4 min-[800px]:grid-cols-2">
            <section className="rounded-[6px] border border-n-200 p-5">
              <h2 className="font-display text-[18px] font-bold">What changes the price</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-[16px] leading-6">
                {(content?.whatChangesPrice ?? ["Tractor size.", "New or rebuilt parts.", "How many hours the job takes."]).map((item) => <li key={item}>{item}</li>)}
              </ul>
            </section>
            <section className="rounded-[6px] border border-n-200 p-5">
              <h2 className="font-display text-[18px] font-bold">Ask the shop</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-[16px] leading-6">
                {ask.map((item) => <li key={item}>{item}</li>)}
              </ul>
              <CopyList lines={ask} />
            </section>
          </div>
          {models.length > 0 ? (
            <section className="mt-8">
              <h2 className="font-display text-[22px] font-bold">Models in these prices</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {models.map((item) => (
                  <li key={item.href}><Link className="inline-flex h-10 items-center rounded-[4px] border border-n-300 px-3 text-[14px] font-semibold text-n-900 no-underline" href={item.href}>{item.name} · {item.count}</Link></li>
                ))}
              </ul>
            </section>
          ) : null}
          {siblings.length > 0 ? (
            <section className="mt-8">
              <h2 className="font-display text-[22px] font-bold">{brandName ? `Other ${brandName} repair costs` : `${label} cost by brand`}</h2>
              <ul className="mt-3 divide-y divide-n-200 border-y border-n-200">
                {siblings.map((item) => (
                  <li key={item.href}><Link className="flex min-h-14 items-center justify-between text-n-900 no-underline" href={item.href}><span className="font-semibold">{item.name}</span><span className="text-[14px] text-n-600">{item.count} prices{item.typical ? ` · ${item.typical} typical` : ""}</span></Link></li>
                ))}
              </ul>
            </section>
          ) : null}
          {dataFaqs.length > 0 ? (
            <section className="mt-8">
              <h2 className="font-display text-[22px] font-bold">{subject} cost: common questions</h2>
              <dl className="mt-3 divide-y divide-n-200 border-y border-n-200">
                {dataFaqs.map((item) => (
                  <div key={item.question} className="py-4">
                    <dt className="text-[16px] font-semibold">{item.question}</dt>
                    <dd className="mt-1 text-[16px] leading-6">{item.answer}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}
          <section className="mt-8">
            <h2 className="font-display text-[22px] font-bold">More questions</h2>
            <Accordion>
              {repairFaqs(phrase).map((item) => (
                <AccordionItem key={item.question} value={item.question} title={item.question}>{item.answer}</AccordionItem>
              ))}
            </Accordion>
          </section>
          {tractorDataUrl ? <p className="mt-6"><a className="text-[15px] font-semibold text-brand-700 underline" href={tractorDataUrl} target="_blank" rel="noopener noreferrer">TractorData specs ↗</a></p> : null}
        </div>
        <aside className="mt-6 min-[1100px]:col-span-4 min-[1100px]:col-start-9">
          <div className="space-y-4 min-[1100px]:sticky min-[1100px]:top-[88px]">
            <div className="rounded-[6px] border border-n-200 p-5">
              <h2 className="font-display text-[18px] font-bold">Got a quote?</h2>
              <form action="/check" method="get" className="mt-3 grid gap-3">
                <input type="hidden" name="repair" value={repairSlug} />
                {brandSlug ? <input type="hidden" name="brand" value={brandSlug} /> : null}
                <label className="text-[15px] font-medium" htmlFor="side-quote">Amount</label>
                <input id="side-quote" name="quote" inputMode="decimal" required placeholder="3200" className="h-12 rounded-[4px] border border-n-300 px-3 text-[16px]" />
                <Button type="submit">Check this quote</Button>
              </form>
            </div>
            <div className="rounded-[6px] border border-n-200 p-5">
              <h2 className="font-display text-[18px] font-bold">Paid for this repair?</h2>
              <Button asChild variant="secondary" className="mt-3 w-full"><Link href={addHref}>Add what you paid</Link></Button>
            </div>
          </div>
        </aside>
      </div>
      <Helpful page={brandSlug ? `/${brandSlug}/${repairSlug}` : `/repairs/${repairSlug}`} repair={repairSlug} brand={brandSlug ?? ""} />
      <CheckBar href={checkHref} watch="price-summary" />
    </article>
  );
}

function modelCards(rows: PriceRecord[]) {
  const counts = new Map<string, { href: string; name: string; count: number }>();
  for (const price of rows) {
    if (!price.model || price.brandSlug === "unknown") continue;
    const href = modelHref(price.brandSlug, price.model, bundledModelPages());
    if (!href) continue;
    const current = counts.get(href) ?? { href, name: price.model, count: 0 };
    current.count += 1;
    counts.set(href, current);
  }
  return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 8);
}
