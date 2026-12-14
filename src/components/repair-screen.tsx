import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { RepairContent } from "../../content/repairs";
import { repairFaqs } from "../../content/repairs";
import { siteOrigin } from "@/config";
import { Accordion, AccordionItem } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckBar } from "./check-bar";
import { Helpful } from "./helpful";
import { CopyList } from "./copy-list";
import { FilterToolbar } from "./filter-toolbar";
import { RepairGlyph } from "./glyphs";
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
  const subject = brandName ? `${brandName} ${repairName}` : repairName;
  const thin = headline.length < 5;
  const graphs: object[] = [{
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.label,
      ...(crumb.href ? { item: `${siteOrigin}${crumb.href}` } : {}),
    })),
  }];
  if (!thin && (tier === "early" || tier === "typical")) {
    graphs.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [{
        "@type": "Question",
        name: `How much does a ${subject.toLowerCase()} cost?`,
        acceptedAnswer: { "@type": "Answer", text: `From ${headline.length} whole-job prices, the typical price is ${money(typical)}.` },
      }],
    });
  }
  const models = modelCards(prices);
  const ask = content?.askTheShop ?? ["What is included?", "Are the parts new or rebuilt?", "How many hours of labor?"];

  return (
    <article className="shell pb-20 min-[1100px]:pb-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graphs) }} />
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-[14px] text-n-600">
        {crumbs.map((crumb, index) => (
          <span key={crumb.label} className="inline-flex items-center gap-1">
            {index > 0 ? <ChevronRight className="size-3.5" aria-hidden /> : null}
            {crumb.href && index < crumbs.length - 1 ? <Link className="no-underline hover:underline" href={crumb.href}>{crumb.label}</Link> : <span aria-current="page">{crumb.label}</span>}
          </span>
        ))}
      </nav>
      <div className="mt-4 min-[1100px]:grid min-[1100px]:grid-cols-12 min-[1100px]:gap-8">
        <div className="min-w-0 min-[1100px]:col-span-8">
          <div className="flex items-start gap-4">
            <RepairGlyph slug={repairSlug} size={48} />
            <div>
              <h1 className="font-display text-[28px] leading-[34px] font-extrabold tracking-[-0.015em] min-[1100px]:text-[36px] min-[1100px]:leading-[42px]">{title}</h1>
              <p className="mt-2 text-[16px] leading-6 text-n-600">What owners paid, with a link to every source.{newest ? ` Updated ${monthYear(newest.year, newest.month) ?? ""}.` : ""}</p>
            </div>
          </div>
          <section id="price-summary" className="mt-6 rounded-[6px] border border-n-200 p-5">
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
                <p className="mt-3 font-display text-[44px] leading-none font-extrabold tabular-nums min-[1100px]:text-[56px]">{money(typical)}</p>
                <p className="mt-2 text-[16px]">Most owners paid {money(roundStat(p25))}–{money(roundStat(p75))}</p>
              </>
            )}
            {values.length > 0 ? (
              <div className="mt-4">
                <RangeBar
                  min={low}
                  max={high}
                  p25={p25}
                  p75={p75}
                  median={mid}
                  prices={headline.map((price) => ({ value: statPrice(price), kind: price.kind === "quoted" ? "quoted" : "paid", label: `${money(statPrice(price))} · ${price.kind === "quoted" ? "Quoted" : "Paid"}` }))}
                  showDots
                  band={!thin && headline.length >= 5}
                />
              </div>
            ) : null}
            <p className="mt-3 text-[14px] text-n-600">{headline.length} prices · {paidCount} paid · {quotedCount} quoted{newest ? ` · newest ${monthYear(newest.year, newest.month)}` : ""} · <Link className="font-semibold text-brand-700 underline" href="/methodology">How we calculate</Link></p>
            {thin ? <Button asChild className="mt-4"><Link href={addHref}>Add a price</Link></Button> : null}
          </section>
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
          <Accordion className="mt-4">
            <AccordionItem value="parts" title={`Parts only (${parts.length})`}>
              {parts.length ? <PriceList rows={parts} showBrand={!brandSlug} /> : <p>No parts-only prices.</p>}
            </AccordionItem>
            <AccordionItem value="labor" title={`Labor only (${labor.length})`}>
              {labor.length ? <PriceList rows={labor} showBrand={!brandSlug} /> : <p>No labor-only prices. See <Link className="text-brand-700 underline" href="/labor-rates">hourly labor rates</Link>.</p>}
            </AccordionItem>
          </Accordion>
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
              <h2 className="font-display text-[22px] font-bold">{brandName ? `Other ${brandName} repairs` : "Same repair, other brands"}</h2>
              <ul className="mt-3 divide-y divide-n-200 border-y border-n-200">
                {siblings.slice(0, 5).map((item) => (
                  <li key={item.href}><Link className="flex min-h-14 items-center justify-between text-n-900 no-underline" href={item.href}><span className="font-semibold">{item.name}</span><span className="text-[14px] text-n-600">{item.count} · {item.typical ?? "collecting"}</span></Link></li>
                ))}
              </ul>
            </section>
          ) : null}
          <section className="mt-8">
            <h2 className="font-display text-[22px] font-bold">Questions</h2>
            <Accordion>
              {repairFaqs(subject).map((item) => (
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
