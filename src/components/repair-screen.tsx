import Link from "next/link";
import { AlertTriangle, ExternalLink, Info, ShieldCheck } from "lucide-react";
import type { RepairContent } from "../../content/repairs";
import { repairFaqs } from "../../content/repairs";
import { money } from "@/lib/format";
import type { PriceRecord } from "@/lib/normalize";
import { monthYear } from "@/lib/present";
import { headlinePrices, median, percentile, roundStat, statPrice, tierFor } from "@/lib/stats";
import { FilterBar } from "./filter-bar";
import { RangeBar } from "./range-bar";
import { StickyBar } from "./sticky-bar";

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
  const bandLow = values.length >= 10 ? percentile(values, 0.25) : low;
  const bandHigh = values.length >= 10 ? percentile(values, 0.75) : high;
  const newest = [...prices].sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || (b.month ?? 0) - (a.month ?? 0))[0];
  const recent = headline.filter((price) => (price.year ?? 0) >= 2021).length;
  const paidCount = headline.filter((price) => price.kind === "paid").length;
  const quotedCount = headline.filter((price) => price.kind === "quoted").length;
  const parts = prices.filter((price) => price.priceType === "parts");
  const labor = prices.filter((price) => price.priceType === "labor");
  const dealerValues = headline.filter((price) => price.provider === "dealer").map(statPrice);
  const independentValues = headline.filter((price) => price.provider === "independent").map(statPrice);
  const showShops = dealerValues.length >= 3 && independentValues.length >= 3;
  const sinceCount = prices.filter((price) => price.priceType === "total" && price.provider !== "diy" && (price.year ?? 0) >= 2021).length;
  const filteredFew = (query.paid === "1" || query.quoted === "1" || query.since === "2021" || Boolean(query.by)) && headline.length < 3;
  const faqs = repairFaqs(brandName ? `${brandName} ${repairName}` : repairName);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.label,
      ...(crumb.href ? { item: crumb.href } : {}),
    })),
  };
  const visible = prices.filter((price) => price.priceType === "total");
  const first = visible.slice(0, 8);
  const rest = visible.slice(8);

  return (
    <article className="pb-28 lg:pb-0">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav aria-label="Breadcrumb" className="text-[16px] leading-6">
        {crumbs.map((crumb, index) => (
          <span key={crumb.label}>
            {index > 0 ? " › " : null}
            {crumb.href && index < crumbs.length - 1 ? (
              <Link className="text-field underline decoration-2" href={crumb.href}>{crumb.label}</Link>
            ) : (
              <span aria-current="page">{crumb.label}</span>
            )}
          </span>
        ))}
      </nav>
      <div className="mt-6 lg:grid lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-8">
          <h1 className="max-w-prose font-serif text-[32px] font-bold leading-[38px] lg:text-[44px] lg:leading-[50px]">{title}</h1>
          <p className="mt-3 max-w-prose text-[18px] leading-7">What owners paid, with a link to every source.</p>
          {filteredFew ? (
            <div className="mt-8 border border-line bg-amber-tint p-5 text-amber-text">
              <p className="flex items-start gap-2 text-[16px] leading-6"><AlertTriangle aria-hidden /> Only {headline.length} prices match these filters.</p>
              <Link className="mt-3 inline-flex min-h-12 items-center font-semibold underline" href={brandSlug ? `/${brandSlug}/${repairSlug}` : `/repairs/${repairSlug}`}>Clear filters</Link>
            </div>
          ) : (
            <PriceHeadline
              tier={tier}
              count={headline.length}
              median={mid}
              low={low}
              high={high}
              bandLow={bandLow}
              bandHigh={bandHigh}
              values={values}
              newest={newest ? monthYear(newest.year, newest.month) : null}
              recent={recent}
              paidCount={paidCount}
              quotedCount={quotedCount}
              addHref={addHref}
            />
          )}
          <div className="mt-6 lg:hidden">
            <Link href={checkHref} className="flex min-h-[52px] items-center justify-center rounded-[12px] bg-rust text-[18px] font-semibold text-white no-underline">Check my quote</Link>
            <Link href={addHref} className="mt-3 inline-flex min-h-12 items-center text-field underline decoration-2">Add what you paid</Link>
          </div>
          {allBrand && headline.length < 5 ? (
            <aside className="mt-8 border border-line bg-card p-5">
              <h2 className="font-serif text-[24px] font-semibold leading-8">Across all brands</h2>
              <p className="mt-2 text-[18px] leading-7">Only {headline.length} {brandName} prices so far. Here is the range across all brands ({allBrand.count} prices).</p>
              <p className="mt-2 text-[18px]">{money(allBrand.low)} to {money(allBrand.high)}</p>
              <Link className="mt-3 inline-flex min-h-12 items-center text-field underline" href={allBrand.href}>See all brands</Link>
            </aside>
          ) : null}
          <section className="mt-12">
            <h2 className="font-serif text-[24px] font-semibold leading-8">What owners paid</h2>
            <div className="mt-4">
              <FilterBar paid={query.paid === "1"} quoted={query.quoted === "1"} since={query.since === "2021"} by={query.by ?? ""} sort={query.sort ?? "new"} sinceDisabled={sinceCount < 3} />
            </div>
            <div className="mt-6 divide-y divide-line">
              {first.map((price) => <PriceLine key={price.id} price={price} />)}
            </div>
            {rest.length > 0 ? (
              <details className="mt-2">
                <summary className="flex min-h-14 cursor-pointer items-center text-[18px] font-semibold">Show {rest.length} more</summary>
                <div className="divide-y divide-line">
                  {rest.map((price) => <PriceLine key={price.id} price={price} />)}
                </div>
              </details>
            ) : null}
            <SplitList label="Parts only" rows={parts} />
            <SplitList label="Labor only" rows={labor} />
          </section>
          {showShops ? (
            <section className="mt-12">
              <h2 className="font-serif text-[24px] font-semibold leading-8">Dealer vs independent shop</h2>
              <ShopLine label="Dealer" values={dealerValues} low={low} high={high} />
              <ShopLine label="Independent shop" values={independentValues} low={low} high={high} />
            </section>
          ) : null}
          <section className="mt-12 max-w-prose">
            <h2 className="font-serif text-[24px] font-semibold leading-8">What changes the price</h2>
            <p className="mt-2 text-[16px] text-muted">Our notes, not from the price list.</p>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-[18px] leading-7">
              {(content?.whatChangesPrice ?? ["Tractor size.", "New or rebuilt parts.", "How many hours the job takes."]).map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>
          <section className="mt-12 max-w-prose border border-line bg-card p-5">
            <h2 className="font-serif text-[24px] font-semibold leading-8">Questions to ask the shop</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-[18px] leading-7">
              {(content?.askTheShop ?? ["What is included?", "Are the parts new or rebuilt?", "How many hours of labor?"]).map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>
          {tractorDataUrl ? (
            <p className="mt-12 text-[18px] leading-7">
              <a className="text-field underline decoration-2" href={tractorDataUrl} target="_blank" rel="noopener noreferrer">Look up your tractor on TractorData.com</a>
            </p>
          ) : null}
          {siblings.length > 0 ? (
            <section className="mt-12">
              <h2 className="font-serif text-[24px] font-semibold leading-8">{brandName ? `Other repairs for ${brandName}` : "Same repair, other brands"}</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {siblings.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="block min-h-[88px] border border-line bg-card p-4 text-ink no-underline">
                      <span className="block text-[20px] font-semibold leading-7">{item.name}</span>
                      <span className="mt-1 block text-[16px] text-muted">{item.count > 0 ? `${item.count} prices${item.typical ? ` · typical ${item.typical}` : ""}` : "Collecting prices"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <section className="mt-12 max-w-prose">
            <h2 className="font-serif text-[24px] font-semibold leading-8">Questions</h2>
            {faqs.map((item) => (
              <details key={item.question} className="border-b border-line">
                <summary className="flex min-h-14 cursor-pointer items-center text-[18px] font-semibold">{item.question}</summary>
                <p className="pb-4 text-[18px] leading-7">{item.answer}</p>
              </details>
            ))}
          </section>
          <p className="mt-12 max-w-prose text-[18px] leading-7">
            The typical price is the middle whole-job price. Parts-only, labor-only, and do-it-yourself prices are not mixed into that number.{" "}
            <Link className="text-field underline" href="/methodology">How we calculated this</Link>
          </p>
        </div>
        <aside className="mt-12 hidden lg:col-span-4 lg:mt-0 lg:block">
          <div className="sticky top-[88px] space-y-4">
            <div className="border border-line bg-card p-5">
              <h2 className="font-serif text-[22px] font-semibold">Got a quote?</h2>
              <form action="/check" method="get" className="mt-4 grid gap-3">
                <input type="hidden" name="repair" value={repairSlug} />
                {brandSlug ? <input type="hidden" name="brand" value={brandSlug} /> : null}
                <label className="text-[16px] font-semibold" htmlFor="side-quote">What is the quote?</label>
                <input id="side-quote" name="quote" inputMode="decimal" required className="h-14 rounded-[8px] border-2 border-line-strong px-3 text-[18px]" placeholder="3200" />
                <button className="min-h-[52px] rounded-[12px] bg-rust text-[18px] font-semibold text-white" type="submit">Check this quote</button>
              </form>
            </div>
            <div className="border border-line bg-soil p-5">
              <h2 className="font-serif text-[22px] font-semibold">Paid for this repair?</h2>
              <Link href={addHref} className="mt-4 flex min-h-[52px] items-center justify-center rounded-[12px] border-2 border-line-strong bg-card text-[18px] font-semibold text-ink no-underline">Add what you paid</Link>
            </div>
          </div>
        </aside>
      </div>
      <StickyBar href={checkHref} label="Check my quote" secondaryHref={addHref} />
    </article>
  );
}

function PriceHeadline({
  tier,
  count,
  median,
  low,
  high,
  bandLow,
  bandHigh,
  values,
  newest,
  recent,
  paidCount,
  quotedCount,
  addHref,
}: {
  tier: string;
  count: number;
  median: number;
  low: number;
  high: number;
  bandLow: number;
  bandHigh: number;
  values: number[];
  newest: string | null;
  recent: number;
  paidCount: number;
  quotedCount: number;
  addHref: string;
}) {
  if (tier === "none") {
    return (
      <div className="mt-8 border border-line bg-soil p-5">
        <p className="text-[18px] leading-7">No prices yet for this repair. Be the first to add one.</p>
        <Link href={addHref} className="mt-4 flex min-h-[52px] items-center justify-center rounded-[12px] bg-rust text-[18px] font-semibold text-white no-underline">Add what you paid</Link>
      </div>
    );
  }
  const eyebrow = tier === "typical" ? "Typical price" : tier === "early" ? "Early estimate" : "Prices so far";
  const note =
    tier === "too-few"
      ? `Only ${count} prices so far, so we can’t say what is typical. Here is what owners reported.`
      : tier === "few"
        ? `Only ${count} prices so far. Treat this as a rough idea, not a typical price.`
        : tier === "early"
          ? `Based on only ${count} prices. It will get better as more owners add theirs.`
          : null;
  return (
    <section className="mt-8 border border-line bg-card p-5 sm:p-6">
      <p className="text-[16px] font-semibold">{eyebrow}</p>
      {tier === "early" || tier === "typical" ? (
        <p className="nums mt-2 font-serif text-[56px] font-bold leading-none lg:text-[72px]">{money(roundStat(median))}</p>
      ) : null}
      {count > 0 ? <p className="mt-3 text-[18px] leading-7">Most owners paid {money(roundStat(bandLow))} to {money(roundStat(bandHigh))}</p> : null}
      {count > 0 ? <RangeBar values={values} low={low} high={high} median={median} bandLow={bandLow} bandHigh={bandHigh} /> : null}
      <p className="mt-4 text-[16px] leading-6 text-muted">
        Based on {count} prices{newest ? ` · newest ${newest}` : ""} · {recent} are from 2021 or newer
        {quotedCount > paidCount ? ` · ${paidCount} paid, ${quotedCount} quoted` : ""}
      </p>
      {note ? (
        <div className="mt-4 flex gap-2 bg-amber-tint p-4 text-[16px] leading-6 text-amber-text">
          <AlertTriangle className="shrink-0" aria-hidden />
          <p>{note} {tier === "early" ? <Link className="font-semibold underline" href={addHref}>Add what you paid</Link> : null}</p>
        </div>
      ) : (
        <p className="mt-4 text-[16px] leading-6">
          <Link className="inline-flex items-center gap-2 text-field underline" href="/methodology"><Info size={20} aria-hidden /> How we get these prices</Link>
        </p>
      )}
    </section>
  );
}

function PriceLine({ price }: { price: PriceRecord }) {
  const when = monthYear(price.year, price.month);
  const bits = [price.brandSlug === "unknown" ? null : price.brand, price.model, when].filter(Boolean);
  return (
    <div className="py-4">
      <p className="nums font-serif text-[24px] font-bold leading-7">{money(price.price)}</p>
      <p className="mt-2 flex flex-wrap gap-2 text-[16px] leading-6">
        <span className="bg-soil px-2 py-1">{price.kind === "quoted" ? "Quoted, not paid" : price.kind === "paid" ? "Paid" : "Reported"}</span>
        {price.provider === "dealer" ? <span className="bg-soil px-2 py-1">Dealer</span> : null}
        {price.provider === "independent" ? <span className="bg-soil px-2 py-1">Independent</span> : null}
        {price.provider === "diy" ? <span className="bg-soil px-2 py-1">DIY</span> : null}
        {price.verified ? <span className="inline-flex items-center gap-1 bg-field px-2 py-1 text-white"><ShieldCheck size={18} aria-hidden /> Verified invoice</span> : null}
        {price.origin === "owner" ? <span className="bg-soil px-2 py-1">Owner submitted</span> : <span className="bg-soil px-2 py-1">Forum post</span>}
      </p>
      {bits.length > 0 ? <p className="mt-2 text-[18px] leading-7">{bits.join(" · ")}</p> : null}
      {price.origin === "owner" || !price.sourceUrl ? (
        <p className="mt-2 text-[16px] leading-6">Owner submitted{when ? `, ${when}` : ""}</p>
      ) : (
        <a className="mt-2 inline-flex min-h-12 items-center gap-2 text-field underline" href={price.sourceUrl} target="_blank" rel="noopener nofollow ugc">
          {price.sourceName}{when ? `, ${when}` : ""} <ExternalLink size={18} aria-hidden />
        </a>
      )}
      <a className="mt-1 inline-flex min-h-12 items-center text-[16px] text-field underline" href={`mailto:privacy@tractorrepaircost.com?subject=${encodeURIComponent(`Price ${price.id}`)}`}>Report a problem</a>
    </div>
  );
}

function SplitList({ label, rows }: { label: string; rows: PriceRecord[] }) {
  if (rows.length === 0) return null;
  const values = rows.map(statPrice).sort((a, b) => a - b);
  return (
    <details className="mt-4 border-t border-line pt-2">
      <summary className="flex min-h-14 cursor-pointer items-center text-[18px] font-semibold">{label} ({rows.length})</summary>
      <p className="text-[16px] leading-6 text-muted">{money(values[0] ?? 0)} to {money(values[values.length - 1] ?? 0)}. These are not in the typical price.</p>
      {rows.map((price) => <PriceLine key={price.id} price={price} />)}
    </details>
  );
}

function ShopLine({ label, values, low, high }: { label: string; values: number[]; low: number; high: number }) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted[Math.floor(sorted.length / 2)] ?? 0;
  return (
    <div className="mt-4">
      <p className="text-[18px] font-semibold">{label} · {money(roundStat(mid))}</p>
      <RangeBar values={sorted} low={low} high={high} median={mid} bandLow={sorted[0] ?? low} bandHigh={sorted[sorted.length - 1] ?? high} />
    </div>
  );
}
