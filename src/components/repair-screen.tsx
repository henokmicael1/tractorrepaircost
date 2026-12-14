import Link from "next/link";
import { AlertTriangle, ExternalLink, Info, ShieldCheck } from "lucide-react";
import type { RepairContent } from "../../content/repairs";
import { repairFaqs } from "../../content/repairs";
import { money, safeHttp } from "@/lib/format";
import type { PriceRecord } from "@/lib/normalize";
import { monthYear } from "@/lib/present";
import { headlinePrices, median, roundStat, statPrice, tierFor } from "@/lib/stats";
import { FilterBar } from "./filter-bar";
import { RangeBar, type PriceDot } from "./range-bar";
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
    <article className="pb-28 min-[1100px]:pb-0">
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
      <div className="mt-6 min-[1100px]:grid min-[1100px]:grid-cols-12 min-[1100px]:gap-8">
        <div className="min-w-0 min-[1100px]:col-span-8">
          <h1 className="max-w-prose font-display text-[32px] font-semibold leading-[38px] tracking-tight min-[1100px]:text-[44px] min-[1100px]:leading-[50px]">{title}</h1>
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
              dots={headline.map((price) => ({ value: statPrice(price), kind: price.kind === "quoted" ? "quoted" as const : "paid" as const }))}
              low={low}
              high={high}
              newest={newest ? monthYear(newest.year, newest.month) : null}
              recent={recent}
              paidCount={paidCount}
              quotedCount={quotedCount}
              addHref={addHref}
            />
          )}
        </div>
        <aside className="mt-6 min-w-0 min-[1100px]:col-span-4 min-[1100px]:col-start-9 min-[1100px]:row-start-1 min-[1100px]:mt-0">
          <div className="min-[1100px]:sticky min-[1100px]:top-[88px] space-y-4">
            <div className="panel p-5">
              <h2 className="font-display text-[22px] font-semibold">Got a quote?</h2>
              <form action="/check" method="get" className="mt-4 grid gap-3">
                <input type="hidden" name="repair" value={repairSlug} />
                {brandSlug ? <input type="hidden" name="brand" value={brandSlug} /> : null}
                <label className="text-[16px] font-semibold" htmlFor="side-quote">What is the quote?</label>
                <input id="side-quote" name="quote" inputMode="decimal" required className="h-14 rounded-xl border border-line-strong bg-card px-3 text-[18px]" placeholder="3200" />
                <button className="min-h-[52px] rounded-xl bg-rust text-[18px] font-semibold text-white transition duration-150 hover:bg-rust-dark" type="submit">Check this quote</button>
              </form>
            </div>
            <div className="rounded-2xl bg-field-tint p-5">
              <h2 className="font-display text-[22px] font-semibold">Paid for this repair?</h2>
              <Link href={addHref} className="mt-4 flex min-h-[52px] items-center justify-center rounded-xl bg-white text-[18px] font-semibold text-field no-underline transition duration-150 hover:bg-field-tint">Add what you paid</Link>
            </div>
          </div>
        </aside>
        <div className="min-w-0 min-[1100px]:col-span-8">
          {allBrand && headline.length < 5 ? (
            <aside className="mt-8 panel p-5">
              <h2 className="font-display text-[24px] font-semibold leading-8">Across all brands</h2>
              <p className="mt-2 text-[18px] leading-7">Only {headline.length} {brandName} prices so far. Here is the range across all brands ({allBrand.count} prices).</p>
              <p className="mt-2 text-[18px]">{money(allBrand.low)} to {money(allBrand.high)}</p>
              <Link className="mt-3 inline-flex min-h-12 items-center text-field underline" href={allBrand.href}>See all brands</Link>
            </aside>
          ) : null}
          <section className="mt-12">
            <h2 className="font-display text-[24px] font-semibold leading-8">What owners paid</h2>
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
              <h2 className="font-display text-[24px] font-semibold leading-8">Dealer vs independent shop</h2>
              <ShopLine label="Dealer" values={dealerValues} />
              <ShopLine label="Independent shop" values={independentValues} />
            </section>
          ) : null}
          <section className="mt-12 max-w-prose">
            <h2 className="font-display text-[24px] font-semibold leading-8">What changes the price</h2>
            <p className="mt-2 text-[16px] text-muted">Our notes, not from the price list.</p>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-[18px] leading-7">
              {(content?.whatChangesPrice ?? ["Tractor size.", "New or rebuilt parts.", "How many hours the job takes."]).map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>
          <section className="mt-12 max-w-prose panel p-5">
            <h2 className="font-display text-[24px] font-semibold leading-8">Questions to ask the shop</h2>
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
              <h2 className="font-display text-[24px] font-semibold leading-8">{brandName ? `Other repairs for ${brandName}` : "Same repair, other brands"}</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {siblings.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="tile block min-h-[88px] p-4 text-ink no-underline">
                      <span className="block text-[20px] font-semibold leading-7">{item.name}</span>
                      <span className="mt-1 block text-[16px] text-muted">{item.count > 0 ? `${item.count} prices${item.typical ? ` · typical ${item.typical}` : ""}` : "Collecting prices"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <section className="mt-12 max-w-prose">
            <h2 className="font-display text-[24px] font-semibold leading-8">Questions</h2>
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
      </div>
      <StickyBar href={checkHref} label="Check my quote" secondaryHref={addHref} />
    </article>
  );
}

function PriceHeadline({
  tier,
  count,
  median,
  dots,
  low,
  high,
  newest,
  recent,
  paidCount,
  quotedCount,
  addHref,
}: {
  tier: string;
  count: number;
  median: number;
  dots: PriceDot[];
  low: number;
  high: number;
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
    <section className="panel mt-8 p-5 sm:p-6">
      <p className="text-[16px] font-semibold">{eyebrow}</p>
      {tier === "early" || tier === "typical" ? (
        <p className="nums mt-2 font-display text-[56px] font-semibold leading-none tracking-tight min-[1100px]:text-[72px]">{money(roundStat(median))}</p>
      ) : null}
      {count >= 10 ? null : count > 0 ? <p className="mt-3 text-[18px] leading-7">Prices ranged from {money(low)} to {money(high)}</p> : null}
      {count > 0 ? <div className="mt-4"><RangeBar dots={dots} median={median} band={count >= 10} /></div> : null}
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
  const source = price.origin === "owner" ? null : safeHttp(price.sourceUrl);
  return (
    <div className="py-4">
      <p className="nums font-display text-[24px] font-semibold leading-7 tracking-tight">{money(price.price)}</p>
      <p className="mt-2 flex flex-wrap gap-2 text-[16px] leading-6">
        <span className="inline-flex items-center rounded-full bg-field-tint px-3 py-1 text-field">{price.kind === "quoted" ? "Quoted" : price.kind === "paid" ? "Paid" : "Reported"}</span>
        {price.provider === "dealer" ? <span className="inline-flex items-center rounded-full bg-soil px-3 py-1">Dealer</span> : null}
        {price.provider === "independent" ? <span className="inline-flex items-center rounded-full bg-soil px-3 py-1">Independent</span> : null}
        {price.provider === "diy" ? <span className="inline-flex items-center rounded-full bg-soil px-3 py-1">DIY</span> : null}
        {price.verified ? <span className="inline-flex items-center gap-1 rounded-full bg-field px-3 py-1 text-white"><ShieldCheck size={18} aria-hidden /> Verified</span> : null}
        {price.origin === "owner" ? <span className="inline-flex items-center rounded-full bg-soil px-3 py-1">Owner submitted</span> : <span className="inline-flex items-center rounded-full bg-soil px-3 py-1">Forum post</span>}
      </p>
      {bits.length > 0 ? <p className="mt-2 text-[18px] leading-7">{bits.join(" · ")}</p> : null}
      {source ? (
        <a className="mt-2 inline-flex min-h-12 items-center gap-2 text-field underline" href={source} target="_blank" rel="noopener nofollow ugc">
          {price.sourceName}{when ? `, ${when}` : ""} <ExternalLink size={18} aria-hidden />
        </a>
      ) : (
        <p className="mt-2 text-[16px] leading-6">{price.origin === "owner" ? "Owner submitted" : price.sourceName}{when ? `, ${when}` : ""}</p>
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

function ShopLine({ label, values }: { label: string; values: number[] }) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted[Math.floor(sorted.length / 2)] ?? 0;
  return (
    <div className="mt-4">
      <p className="text-[18px] font-semibold">{label} · {money(roundStat(mid))}</p>
      <RangeBar dots={sorted.map((value) => ({ value, kind: "paid" }))} median={mid} band={sorted.length >= 10} />
    </div>
  );
}
