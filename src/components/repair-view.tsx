import Link from "next/link";
import { partsLinksFor, site } from "@/config";
import type { RepairGroup } from "@/lib/catalog";
import {
  kindLabel,
  money,
  moneyRange,
  priceTypeLabel,
  pricesWord,
  publicWorkLabel,
  publicRegion,
  safeHttp,
  yearSpan,
} from "@/lib/format";
import type { PriceRecord } from "@/lib/normalize";
import { commonModel, headlinePrices, providerMedian, summarize } from "@/lib/stats";
import { SharePrompt } from "./share-prompt";

export function RepairView({ group }: { group: RepairGroup }) {
  const headline = headlinePrices(group.prices);
  const summary = summarize(headline.rows);
  const dealer = providerMedian(headline.rows, "dealer");
  const independent = providerMedian(headline.rows, "independent");
  const model = commonModel(group.prices);
  const years = yearSpan(group.prices.map((price) => price.year).filter((year): year is number => year !== null));
  const paid = group.prices.filter((price) => price.kind === "paid").length;
  const shareHref =
    group.scope === "all"
      ? `/share?repair=${group.repairSlug}`
      : `/share?brand=${group.brandSlug}&repair=${group.repairSlug}`;
  const parts = partsLinksFor(group.repairSlug).filter((link) => safeHttp(link.href));

  return (
    <article className="space-y-5">
      <header>
        <p className="text-sm font-bold uppercase tracking-wide text-forest">{group.brand}</p>
        <h1 className="mt-1 font-serif text-4xl leading-tight text-forest-dark">{group.repair}</h1>
        <p className="mt-2 text-lg text-muted">
          {pricesWord(group.prices.length)} from owners.
          {years ? ` From ${years}.` : ""} {paid === group.prices.length ? "These are prices they paid." : "Some are prices they paid. Some are quotes they were given."}
        </p>
      </header>

      <section className="rounded-3xl border border-line bg-card p-5 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-wide text-muted">Typical</p>
        <p className="mt-1 font-sans text-5xl font-bold tabular-nums leading-none text-forest-dark">{money(summary.median)}</p>
        <div className="mt-5 px-3">
          <div className="relative h-3 rounded-full bg-[#efe6d4]">
            <div className="absolute inset-y-0 left-0 rounded-full bg-[#f0c9a0]" style={{ width: `${markPercent(summary.low, summary.high, summary.median)}%` }} />
            <div
              className="absolute top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-orange shadow"
              style={{ left: `${markPercent(summary.low, summary.high, summary.median)}%` }}
            />
          </div>
          <div className="mt-3 flex justify-between text-sm font-bold text-muted">
            <span>{money(summary.low)} low</span>
            <span>{money(summary.high)} high</span>
          </div>
        </div>
        <p className="mt-4 text-base text-muted">
          {headline.partialsSeparate
            ? `Typical uses ${pricesWord(summary.count)} for the whole job. Parts-only and labor-only prices are marked in the list.`
            : "Prices include parts and labor when the post gave a total."}
        </p>
      </section>

      {summary.count < site.honestBelow ? (
        <p className="text-lg">
          {summary.count} prices so far.{" "}
          <Link className="font-bold text-forest underline" href={shareHref}>
            Share what you paid
          </Link>{" "}
          to make this more accurate.
        </p>
      ) : null}

      {group.repairSlug === "hydraulic-cylinder-reseal" ? (
        <p className="rounded-2xl bg-gold px-4 py-3 text-base">
          These prices are sometimes for one cylinder and sometimes for a pair.
        </p>
      ) : null}

      {dealer !== null && independent !== null ? (
        <section className="rounded-3xl border border-line bg-card p-5">
          <h2 className="text-xl font-bold">Dealer and independent shop</h2>
          <div className="mt-4 space-y-4">
            <ShopBar label="Dealer" value={dealer} low={summary.low} high={summary.high} color="#c2410c" />
            <ShopBar label="Independent shop" value={independent} low={summary.low} high={summary.high} color="#14663a" />
          </div>
        </section>
      ) : dealer !== null ? (
        <p className="text-base text-muted">Not enough independent shop prices yet.</p>
      ) : independent !== null ? (
        <p className="text-base text-muted">Not enough dealer prices yet.</p>
      ) : null}

      <section>
        <h2 className="text-xl font-bold">What owners paid</h2>
        <ul className="mt-3 space-y-3">
          {group.prices.map((price) => (
            <PriceRow key={price.id} price={price} showBrand={group.scope === "all"} />
          ))}
        </ul>
        <p className="mt-3 text-sm text-muted">Each Source link opens the original thread. We do not republish the posts.</p>
      </section>

      <aside className="rounded-3xl bg-moss px-5 py-4 text-base leading-snug">
        <p>
          {model ? `A lot of these prices are for a ${model}. ` : "Tractors of the same brand are not all the same. "}
          <a className="font-bold text-forest underline" href="https://www.tractordata.com/" target="_blank" rel="noopener noreferrer">
            Look up full specs on TractorData.com
          </a>
          .
        </p>
      </aside>

      <section className="rounded-3xl border border-line bg-card p-5">
        <h2 className="text-xl font-bold">Parts for this job</h2>
        {parts.length > 0 ? (
          <ul className="mt-3 space-y-2">
            {parts.map((link) => (
              <li key={link.href}>
                <a className="font-bold text-forest underline" href={link.href} target="_blank" rel="noopener noreferrer">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-muted">Part links for this job are not set up yet.</p>
        )}
      </section>

      {site.adSlot.enabled ? (
        <aside aria-label="Advertisement" className="rounded-3xl border-2 border-dashed border-line px-5 py-6 text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-muted">{site.adSlot.label}</p>
          <p className="mt-1 text-muted">Ad space</p>
        </aside>
      ) : null}

      <SharePrompt href={shareHref} />
    </article>
  );
}

function markPercent(low: number, high: number, mark: number): number {
  if (high <= low) return 50;
  return Math.min(100, Math.max(0, ((mark - low) / (high - low)) * 100));
}

function ShopBar({ label, value, low, high, color }: { label: string; value: number; low: number; high: number; color: string }) {
  const span = Math.max(high - low, 1);
  const width = Math.min(100, Math.max(14, ((value - low) / span) * 100));
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-bold">{label}</span>
        <span className="font-sans text-2xl font-bold tabular-nums">{money(value)}</span>
      </div>
      <div className="mt-1 h-3 rounded-full bg-[#efe6d4]">
        <div className="h-3 rounded-full" style={{ width: `${width}%`, background: color }} />
      </div>
    </div>
  );
}

function PriceRow({ price, showBrand }: { price: PriceRecord; showBrand: boolean }) {
  const source = safeHttp(price.sourceUrl);
  const brand = showBrand ? (price.brandSlug === "unknown" ? "Unknown brand" : price.brand) : null;
  const title = [brand, price.model, publicWorkLabel(price.origin, price.provider)].filter(Boolean).join(" · ") || "Owner";
  const details = [publicRegion(price.region), price.year ? String(price.year) : null, kindLabel(price.kind), priceTypeLabel(price.priceType)]
    .filter(Boolean)
    .join(" · ");
  return (
    <li className="rounded-3xl border border-line bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-lg font-bold leading-snug">{title}</p>
          {details ? <p className="mt-1 text-muted">{details}</p> : null}
        </div>
        <p className="font-sans text-2xl font-bold tabular-nums leading-none text-forest-dark">{moneyRange(price.price, price.priceHigh)}</p>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        {price.verified ? (
          <span title="This price came with an invoice photo." className="inline-flex min-h-10 items-center rounded-full bg-moss px-3 text-sm font-bold text-forest-dark">
            Verified
          </span>
        ) : (
          <span />
        )}
        {source ? (
          <a
            href={source}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center rounded-full border-2 border-forest px-4 font-bold text-forest"
          >
            Source
          </a>
        ) : (
          <span className="text-sm font-bold text-muted">Shared here</span>
        )}
      </div>
    </li>
  );
}
