import type { Metadata } from "next";
import Link from "next/link";
import { repairContent } from "../../../content/repairs";
import { brandContent } from "../../../content/brands";
import { CompareList } from "@/components/price-list";
import { QuoteForm } from "@/components/quote-form";
import { RangeBar } from "@/components/range-bar";
import { Helpful } from "@/components/helpful";
import { ShareResult } from "@/components/share-result";
import { Accordion, AccordionItem } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { CopyList } from "@/components/copy-list";
import { money } from "@/lib/format";
import { byBrandRepair, byRepair } from "@/lib/assemble";
import { getAllPrices } from "@/lib/catalog";
import { CountEvent } from "@/components/count-event";
import { judgeQuote, median, percentile, rangeBucket, roundStat, statPrice, verdictTitle } from "@/lib/stats";

export const metadata: Metadata = {
  title: "Check a shop quote",
  robots: { index: false, follow: false },
  alternates: { canonical: "/check" },
};

export default async function CheckPage({
  searchParams,
}: {
  searchParams: Promise<{ repair?: string; brand?: string; quote?: string; covers?: string; by?: string; error?: string }>;
}) {
  const params = await searchParams;
  const all = await getAllPrices();
  const amount = Number(String(params.quote ?? "").replace(/[$,\s]/g, ""));
  const validAmount = Number.isFinite(amount) && amount >= 50 && amount <= 100000;
  const repair = repairContent.find((item) => item.slug === params.repair);
  const brand = params.brand === "any" ? "" : params.brand ?? "";
  const showResult = Boolean(repair && params.quote && validAmount);
  return (
    <div className="shell mx-auto max-w-[640px] py-6 sm:py-10">
      {showResult && repair ? (
        <Result all={all} repairSlug={repair.slug} repairName={repair.name} brand={brand} quote={amount} covers={params.covers ?? "total"} by={params.by === "unsure" ? "" : params.by ?? ""} ask={repair.askTheShop} />
      ) : (
        <>
          <h1 className="font-display text-[28px] leading-[34px] font-extrabold min-[640px]:text-[36px] min-[640px]:leading-[42px]">Check a shop quote</h1>
          <p className="mt-2 text-[16px] leading-6 text-n-600">Compare what you were quoted with what owners paid. We don’t ask for your name, phone, or location.</p>
          {params.error === "amount" || (params.quote && !validAmount) ? <p className="mt-3 text-[14px] text-signal-600" role="alert">Enter the amount on the quote, like 3200.</p> : null}
          {params.quote && !repair ? <p className="mt-3 text-[14px] text-signal-600" role="alert">Pick a repair from the list.</p> : null}
          <QuoteForm
            repairs={repairContent.map((item) => ({ value: item.slug, label: item.name }))}
            brands={brandContent.map((item) => ({ value: item.slug, label: item.name }))}
            initial={{ repair: params.repair, brand: brand || "any", quote: params.quote, covers: params.covers, by: params.by }}
          />
        </>
      )}
    </div>
  );
}

function Result({
  all,
  repairSlug,
  repairName,
  brand,
  quote,
  covers,
  by,
  ask,
}: {
  all: Awaited<ReturnType<typeof prices>>;
  repairSlug: string;
  repairName: string;
  brand: string;
  quote: number;
  covers: string;
  by: string;
  ask: string[];
}) {
  const pool = brand ? byBrandRepair(all, brand, repairSlug) : byRepair(all, repairSlug);
  const set = pool.filter((price) => {
    if (covers === "parts") return price.priceType === "parts";
    if (covers === "labor") return price.priceType === "labor";
    return price.priceType === "total" && price.provider !== "diy";
  });
  const values = set.map(statPrice).sort((a, b) => a - b);
  const judged = judgeQuote(quote, values);
  const low = values[0] ?? quote;
  const high = values[values.length - 1] ?? quote;
  const medianValue = values.length ? median(values) : quote;
  const typical = roundStat(medianValue);
  const p25 = values.length ? percentile(values, 0.25) : low;
  const p75 = values.length ? percentile(values, 0.75) : high;
  const bucket = rangeBucket(quote, values);
  const title = verdictTitle(judged.higherThan, judged.total, quote, low);
  const gap = quote - typical;
  const comparison = values.length < 5 ? null : gap === 0 ? `the same as the typical ${money(typical)}` : gap > 0 ? `${money(gap)} above the typical ${money(typical)}` : `${money(-gap)} below the typical ${money(typical)}`;
  const brandName = brandContent.find((item) => item.slug === brand)?.name;
  const badge = bucket === "under" ? "BELOW ANYTHING WE HAVE" : bucket === "low" ? "LOW" : bucket === "high" ? "HIGH" : bucket === "over" ? "ABOVE ANYTHING WE HAVE" : bucket === "typical" ? "TYPICAL" : "NOT ENOUGH DATA";
  const tone = bucket === "under" || bucket === "low" ? "below" : bucket === "over" || bucket === "high" ? "above" : bucket === "typical" ? "within" : "thin";
  const edge = bucket === "over" || bucket === "high" ? "border-l-signal-600" : bucket === "under" || bucket === "low" ? "border-l-[var(--warn)]" : "border-l-[var(--ok)]";
  const closest = [...set].sort((a, b) => Math.abs(statPrice(a) - quote) - Math.abs(statPrice(b) - quote)).slice(0, 3);
  const shareText = `${brandName ? `${brandName} ` : ""}${repairName}: your quote ${money(quote)} is ${badge.toLowerCase()}.`;
  return (
    <div data-testid="verdict" className={`rounded-[6px] border border-n-200 border-l-4 p-5 ${edge}`}>
      <CountEvent name="quote" repair={repairSlug} brand={brand} bucket={bucket} />
      <Badge tone={tone}>{badge}</Badge>
      <h1 className="mt-2 font-display text-[28px] leading-[34px] font-extrabold text-ink">{title}</h1>
      <p className="mt-1 text-[16px] text-n-700">Your quote {money(quote)}{brandName ? ` · ${brandName}` : ""} · {repairName}</p>
      <p className="mt-2 text-[16px] leading-6">{comparison ? `Your quote is ${comparison}. Most owners paid ${money(roundStat(p25))}–${money(roundStat(p75))}.` : `We have ${judged.total} prices, so this is only a rough check.`}</p>
      {judged.total > 0 && judged.total < 10 ? <p className="mt-2 text-[16px] leading-6">We only have {judged.total} prices, so treat this as a rough check.</p> : null}
      {values.length > 0 ? (
        <div className="mt-4">
          <RangeBar min={low} max={high} p25={p25} p75={p75} median={medianValue} quote={quote} band={values.length >= 5} prices={set.map((price) => ({ value: statPrice(price), kind: price.kind === "quoted" ? "quoted" : "paid", label: "" }))} />
        </div>
      ) : null}
      <p className="mt-3 text-[14px] text-n-600">{values.length >= 10 ? "Typical" : values.length >= 5 ? "Early estimate" : "Not enough data"} · {values.length} prices · <Link className="inline-flex min-h-11 items-center font-semibold text-brand-700 underline" href={brand ? `/${brand}/${repairSlug}` : `/repairs/${repairSlug}`}>See the {values.length} prices</Link></p>
      {closest.length > 0 ? (
        <>
          <h2 className="mt-4 font-display text-[18px] font-bold">Prices near this quote</h2>
          <CompareList rows={closest} />
        </>
      ) : null}
      <ShareResult title="Tractor repair quote check" text={shareText} />
      <Helpful page="/check" repair={repairSlug} brand={brand} />
      <div className="mt-4">
        <Accordion defaultValue={["ask"]}>
          <AccordionItem value="ask" title="Questions to ask the shop">
            <ul className="list-disc space-y-1 pl-5">{ask.map((item) => <li key={item}>{item}</li>)}</ul>
            <CopyList lines={ask} />
          </AccordionItem>
        </Accordion>
      </div>
      <p className="mt-4"><Link className="inline-flex h-12 items-center rounded-[4px] border border-n-300 px-5 text-[15px] font-semibold text-n-900 no-underline" href={`/add?repair=${repairSlug}&brand=${brand}&quote=${quote}&status=quoted`}>Add what you paid</Link></p>
      <p className="mt-2"><Link className="inline-flex h-11 items-center text-[15px] text-brand-700 underline" href="/check">Check a different quote</Link></p>
    </div>
  );
}
