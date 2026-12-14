import type { Metadata } from "next";
import Link from "next/link";
import { minPrices, site } from "@/config";
import { QuoteResult } from "@/components/quote-result";
import { getPublishedGroups, groupPath } from "@/lib/catalog";
import { yearSpan } from "@/lib/format";
import { headlinePrices, quoteBand, shareBelow, statPrice, summarize } from "@/lib/stats";

export const metadata: Metadata = {
  title: "Check a tractor repair quote",
  description: `See if a shop quote is low, typical, or high compared with prices owners shared on ${site.name}.`,
  alternates: { canonical: "/check" },
};

export default async function CheckPage({
  searchParams,
}: {
  searchParams: Promise<{ brand?: string; repair?: string; price?: string }>;
}) {
  const params = await searchParams;
  const groups = await getPublishedGroups();
  const brands = unique(groups.map((group) => ({ slug: group.brandSlug, name: group.brand })));
  const repairs = unique(groups.map((group) => ({ slug: group.repairSlug, name: group.repair })));
  const brand = params.brand ?? "";
  const repair = params.repair ?? "";
  const priceRaw = (params.price ?? "").replace(/[$,\s]/g, "");
  const quote = priceRaw === "" ? null : Math.round(Number(priceRaw));
  const priceInvalid = priceRaw !== "" && (!Number.isFinite(quote) || (quote ?? 0) < 1 || (quote ?? 0) > 80000);
  const group = groups.find((item) => item.brandSlug === brand && item.repairSlug === repair) ?? null;

  return (
    <div>
      <h1 className="font-serif text-4xl leading-tight text-forest-dark">Check my quote</h1>
      <p className="mt-3 text-lg leading-snug">Pick the brand and the repair. Enter the price the shop gave you.</p>

      <form action="/check" method="get" className="mt-5 space-y-4">
        <div>
          <label htmlFor="brand" className="font-bold">
            Brand
          </label>
          <select id="brand" name="brand" defaultValue={brand} required className="mt-2 w-full min-h-14 rounded-2xl border-2 border-line bg-card px-4 text-lg">
            <option value="">Select brand</option>
            {brands.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="repair" className="font-bold">
            Repair
          </label>
          <select id="repair" name="repair" defaultValue={repair} required className="mt-2 w-full min-h-14 rounded-2xl border-2 border-line bg-card px-4 text-lg">
            <option value="">Select repair</option>
            {repairs.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="price" className="font-bold">
            Your quote
          </label>
          <input
            id="price"
            name="price"
            inputMode="decimal"
            defaultValue={params.price ?? ""}
            placeholder="5000"
            required
            className="mt-2 w-full min-h-14 rounded-2xl border-2 border-line bg-card px-4 text-lg"
          />
        </div>
        <button type="submit" className="inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-forest text-lg font-bold text-white">
          Check
        </button>
      </form>

      {priceInvalid ? <p className="mt-4 text-lg font-bold text-orange">Enter a price from $1 to $80,000.</p> : null}

      {brand && repair && !group && !priceInvalid ? (
        <p className="mt-4 text-lg">
          We need at least {minPrices()} whole-job prices for that pair before we can compare a quote.{" "}
          <Link className="font-bold text-forest underline" href={`/share?brand=${encodeURIComponent(brand)}&repair=${encodeURIComponent(repair)}`}>
            Share what you paid
          </Link>
          .
        </p>
      ) : null}

      {group && quote !== null && !priceInvalid ? <Checked group={group} quote={quote} /> : null}
    </div>
  );
}

function Checked({
  group,
  quote,
}: {
  group: Awaited<ReturnType<typeof getPublishedGroups>>[number];
  quote: number;
}) {
  const rows = headlinePrices(group.prices).rows;
  const summary = summarize(rows);
  const share = shareBelow(quote, rows.map((price) => statPrice(price)));
  const years = yearSpan(group.prices.map((price) => price.year).filter((year): year is number => year !== null));
  return (
    <QuoteResult
      band={quoteBand(share)}
      share={share}
      quote={quote}
      typical={summary.median}
      count={rows.length}
      years={years}
      repairHref={groupPath(group)}
      shareHref={group.scope === "all" ? `/share?repair=${group.repairSlug}` : `/share?brand=${group.brandSlug}&repair=${group.repairSlug}`}
      brand={group.brand}
      repair={group.repair}
    />
  );
}

function unique(items: { slug: string; name: string }[]): { slug: string; name: string }[] {
  const map = new Map<string, string>();
  for (const item of items) map.set(item.slug, item.name);
  return [...map.entries()]
    .map(([slug, name]) => ({ slug, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
