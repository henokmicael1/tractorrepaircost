import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { RepairContent } from "../../content/repairs";
import { repairFaqs } from "../../content/repairs";
import { siteOrigin } from "@/config";
import { costFaqs, costIntro, crumbList, dataLastModified, jsonLd, priceDataset, repairLabel, repairPhrase, seoStats } from "@/lib/seo";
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
import { modelSlug } from "@/lib/search";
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
  const graphs: object[] = [crumbList(siteOrigin, crumbs.map((crumb) => ({ ...crumb })))];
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

  return (
    <article className="shell pb-20 min-[1100px]:pb-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(graphs) }} />
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-[14px] text-n-600">
        {crumbs.map((crumb, index) => (
          <span key={crumb.label} className="inline-flex items-center gap-1">
            {index > 0 ? <ChevronRight className="size-3.5" aria-hidden /> : null}
            {crumb.href && index < crumbs.length - 1 ? <Link className="inline-flex min-h-11 items-center no-underline hover:underline" href={crumb.href}>{crumb.label}</Link> : <span className="inline-flex min-h-11 items-center" aria-current="page">{crumb.label}</span>}
          </span>
        ))}
      </nav>
      <div className="mt-2 min-[1100px]:grid min-[1100px]:grid-cols-12 min-[1100px]:gap-8">
        <div className="min-w-0 min-[1100px]:col-span-8">
          <div>
              <h1 className="font-display text-[28px] leading-[34px] font-extrabold tracking-[-0.015em] min-[1100px]:text-[36px] min-[1100px]:leading-[42px]">{title}</h1>
              <p className="mt-2 text-[16px] leading-6 text-n-600">{intro ? intro : "What owners paid, with a link to every source."}{newest ? ` Updated ${monthYear(newest.year, newest.month) ?? ""}.` : ""} Every price below links to its source.</p>
          </div>
          <section id="price-summary" className="mt-3 rounded-[6px] border border-n-200 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">{thin ? "Not enough data" : tier === "typical" ? "Typical price" : "Early estimate"}</p>
              <Badge tone={thin ? "thin" : tier === "typical" ? "typical" : "early"}>{thin ? "Not enough data" : `${tier === "typical" ? "Typical" : "Early estimate"} · ${headline.length} prices`}</Badge>
            </div>
            {thin ? (
              <>
                <p className="mt-3 font-display text-[28px] font-extrabold">Not enough data yet</p>
                <p className="mt-2 text-[16px]">{headline.length ? `Range ${money(low)}–${money(high)} · ${headline.length} prices` : "No whole-job prices yet."}</p>
              </>
            ) : (
              <>
                <p className="mt-2 font-display text-[40px] leading-none font-extrabold tabular-nums min-[1100px]:text-[48px]">{money(typical)}</p>
                <p className="mt-1 text-[16px]">Most owners paid {money(roundStat(p25))}–{money(roundStat(p75))}</p>
              </>
            )}
            {values.length > 0 ? (
              <div className="mt-3">
                <RangeBar
                  min={low}
                  max={high}
                  p25={p25}
                  p75={p75}
                  median={mid}
                  prices={headline.map((price) => ({ value: statPrice(price), kind: price.kind === "quoted" ? "quoted" as const : "paid" as const, label: "" }))}
                  band={!thin && headline.length >= 5}
                />
              </div>
            ) : null}
            <p className="mt-2 text-[14px] text-n-600">Paid ticks are solid. Quoted ticks are open. {headline.length} prices · {paidCount} paid · {quotedCount} quoted{newest ? ` · newest ${monthYear(newest.year, newest.month)}` : ""} · <Link className="inline-flex min-h-11 items-center font-semibold text-brand-700 underline" href="/methodology">How we calculate</Link></p>
            {thin ? <Button asChild className="mt-4"><Link href={addHref}>Add a price</Link></Button> : null}
          </section>
          {guideBySlug(repairSlug) ? (
            <p className="mt-4 text-[16px] leading-6">New to this repair? <Link className="font-semibold text-brand-700 underline" href={`/guides/${repairSlug}`}>Read the plain-English guide to {repairPhrase(repairSlug, repairName)} cost</Link>: signs, what changes the price, and what to ask the shop.</p>
          ) : null}
          {thin && allBrand ? (
            <p className="mt-4 text-[16px]"><Link className="font-semibold text-brand-700 underline" href={allBrand.href}>All brands for this repair</Link> · {allBrand.count} prices, {money(allBrand.low)}–{money(allBrand.high)}</p>
          ) : null}
          <h2 className="mt-8 font-display text-[22px] font-bold min-[1100px]:text-[24px]">What owners paid ({visible.length})</h2>
          <FilterToolbar
            paid={query.paid === "1"}
            quoted={query.quoted === "1"}
            since={query.since === "2021"}
            by={query.by ?? ""}
            sort={query.sort ?? "new"}
            counts={{ all: visible.length, paid: visible.filter((price) => price.kind === "paid").length, quoted: visible.filter((price) => price.kind === "quoted").length }}
          />
          <PriceList rows={visible} showBrand={!brandSlug} />
          {parts.length + labor.length > 0 ? (
            <Accordion className="mt-4">
              {parts.length > 0 ? <AccordionItem value="parts" title={`Parts only (${parts.length})`}><PriceList rows={parts} showBrand={!brandSlug} /></AccordionItem> : null}
              {labor.length > 0 ? <AccordionItem value="labor" title={`Labor only (${labor.length})`}><PriceList rows={labor} showBrand={!brandSlug} /></AccordionItem> : null}
            </Accordion>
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
    const slug = modelSlug(price.model);
    if (!slug) continue;
    const href = `/${price.brandSlug}/model/${slug}`;
    const current = counts.get(href) ?? { href, name: price.model, count: 0 };
    current.count += 1;
    counts.set(href, current);
  }
  return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 8);
}
