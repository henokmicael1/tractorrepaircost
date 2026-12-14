import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, CircleHelp, Info } from "lucide-react";
import { repairContent } from "../../../content/repairs";
import { brandContent } from "../../../content/brands";
import { money } from "@/lib/format";
import { byBrandRepair, byRepair, prices } from "@/lib/assemble";
import { recordEvent } from "@/lib/events";
import { judgeQuote, median, roundStat, statPrice, verdictTitle } from "@/lib/stats";
import { RangeBar } from "@/components/range-bar";

export const metadata: Metadata = {
  title: "Check my quote",
  robots: { index: false, follow: false },
  alternates: { canonical: "/check" },
};

export default async function CheckPage({
  searchParams,
}: {
  searchParams: Promise<{ repair?: string; brand?: string; quote?: string; covers?: string; by?: string; error?: string }>;
}) {
  const params = await searchParams;
  const all = await prices();
  const amount = Number(String(params.quote ?? "").replace(/[$,\s]/g, ""));
  const validAmount = Number.isFinite(amount) && amount >= 50 && amount <= 100000;
  const repair = repairContent.find((item) => item.slug === params.repair);
  const showResult = Boolean(repair && params.quote && validAmount);
  return (
    <div className="mx-auto max-w-[600px]">
      {showResult && repair ? (
        <Result all={all} repairSlug={repair.slug} repairName={repair.name} brand={params.brand ?? ""} quote={amount} covers={params.covers ?? "total"} by={params.by ?? ""} ask={repair.askTheShop} />
      ) : (
        <>
          <h1 className="font-display text-[32px] font-bold leading-[38px]">Check my quote</h1>
          <p className="mt-3 text-[18px] leading-7">Tell us what a shop quoted. We’ll compare it with what owners paid.</p>
          {params.error === "amount" || (params.quote && !validAmount) ? (
            <p className="mt-4 flex gap-2 text-red-text" role="alert"><AlertTriangle aria-hidden /> Enter the amount on your quote, like 3200.</p>
          ) : null}
          {params.quote && !repair ? <p className="mt-4 text-red-text" role="alert">Pick a repair from the list.</p> : null}
          <form action="/check" method="get" className="mt-6 grid gap-4">
            <label className="grid gap-1 text-[16px] font-semibold">
              What repair?
              <select name="repair" defaultValue={params.repair ?? ""} required className="h-14 rounded-xl border border-line bg-white px-3 text-[18px] font-normal">
                <option value="">Select a repair</option>
                {repairContent.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-[16px] font-semibold">
              What is the quote?
              <input name="quote" inputMode="decimal" required defaultValue={params.quote ?? ""} placeholder="3200" className="h-14 rounded-xl border border-line bg-white px-3 text-[18px]" />
            </label>
            <fieldset>
              <legend className="text-[16px] font-semibold">What does the quote cover?</legend>
              <div className="mt-2 grid gap-2">
                <Radio name="covers" value="total" label="The whole job" defaultChecked={!params.covers || params.covers === "total"} />
                <Radio name="covers" value="parts" label="Parts only" defaultChecked={params.covers === "parts"} />
                <Radio name="covers" value="labor" label="Labor only" defaultChecked={params.covers === "labor"} />
              </div>
            </fieldset>
            <fieldset>
              <legend className="text-[16px] font-semibold">Who quoted it?</legend>
              <div className="mt-2 grid gap-2">
                <Radio name="by" value="dealer" label="Dealer" defaultChecked={params.by === "dealer"} />
                <Radio name="by" value="independent" label="Independent shop" defaultChecked={params.by === "independent"} />
                <Radio name="by" value="" label="Not sure" defaultChecked={!params.by} />
              </div>
            </fieldset>
            <details>
              <summary className="flex min-h-14 cursor-pointer items-center text-[18px] font-semibold">More details</summary>
              <label className="mt-2 grid gap-1 text-[16px] font-semibold">
                What tractor brand?
                <select name="brand" defaultValue={params.brand ?? ""} className="h-14 rounded-xl border border-line bg-white px-3 text-[18px] font-normal">
                  <option value="">Any brand</option>
                  {brandContent.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
                </select>
              </label>
            </details>
            <button className="min-h-[52px] rounded-xl bg-rust text-[18px] font-semibold text-white" type="submit">Check this quote</button>
          </form>
          <p className="mt-4 text-[16px] text-muted">We don’t ask for your name, phone number, or location.</p>
        </>
      )}
    </div>
  );
}

function Radio({ name, value, label, defaultChecked }: { name: string; value: string; label: string; defaultChecked: boolean }) {
  return (
    <label className="flex min-h-14 items-center gap-3 rounded-xl border border-line bg-white px-3 text-[18px]">
      <input type="radio" name={name} value={value} defaultChecked={defaultChecked} />
      {label}
    </label>
  );
}

async function Result({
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
  if (by === "dealer" || by === "independent") {
    // keep the comparison set as the repair set; who quoted is context, not a filter that hides the verdict
  }
  const values = set.map(statPrice).sort((a, b) => a - b);
  const judged = judgeQuote(quote, values);
  const low = values[0] ?? quote;
  const medianValue = values.length ? median(values) : quote;
  const typical = roundStat(medianValue);
  const gap = quote - typical;
  const comparison = values.length < 5
    ? null
    : gap === 0
      ? `The same as the typical ${money(typical)}`
      : gap > 0
        ? `${money(gap)} above the typical ${money(typical)}`
        : `${money(-gap)} below the typical ${money(typical)}`;
  const brandName = brandContent.find((item) => item.slug === brand)?.name;
  const title = verdictTitle(judged.higherThan, judged.total, quote, low);
  const bucket = title.startsWith("Higher") || title.startsWith("On the high") ? "high" : title.startsWith("Lower") ? "low" : title.startsWith("Close") ? "typical" : "unknown";
  await recordEvent({ name: "quote", repair: repairSlug, brand: brand || null, bucket });
  const tone = title.startsWith("Close") ? "bg-field-tint" : title.startsWith("Lower") ? "bg-blue-tint" : title.startsWith("We can") ? "bg-soil" : title.startsWith("On the high") ? "bg-amber-tint" : "bg-red-tint";
  const sentence = judged.verdict === "unknown"
    ? `We have only ${judged.total} prices for this repair, so we can’t say if your quote is high or low.`
    : title.startsWith("Lower")
      ? `Your quote of ${money(quote)} is lower than prices we have. Ask what parts are included before you treat it as a bargain.`
      : title.startsWith("Close")
        ? `Your quote of ${money(quote)} is close to what owners paid for this repair.`
        : title === "Higher than every price we have"
          ? `Your quote of ${money(quote)} is higher than every price we have. Get a second quote before you say yes.`
          : title === "Higher than most"
            ? `Your quote of ${money(quote)} is higher than most prices we have. Ask what is included before you say yes.`
            : `Your quote of ${money(quote)} is on the high side. Ask the shop what is included and if parts are new or rebuilt.`;
  return (
    <div>
      <h1 className="font-display text-[32px] font-semibold leading-[38px] tracking-tight">Your quote: {money(quote)}</h1>
      <p className="mt-2 text-[18px] leading-7">{[brandName, repairName.toLowerCase(), by === "dealer" ? "quoted by a dealer" : by === "independent" ? "quoted by an independent shop" : null].filter(Boolean).join(" · ")}</p>
      <section className={`panel mt-6 p-5 ${tone}`}>
        <h2 className="flex items-center gap-2 font-display text-[30px] font-semibold leading-9">
          {title.startsWith("Close") ? <CheckCircle2 aria-hidden /> : title.startsWith("Lower") ? <Info aria-hidden /> : <AlertTriangle aria-hidden />}
          {title}
        </h2>
        <p className="mt-3 text-[18px] leading-7">{sentence}</p>
        {judged.total > 0 && judged.total < 10 ? <p className="mt-3 text-[18px] leading-7">We only have {judged.total} prices, so treat this as a rough check.</p> : null}
        {values.length > 0 ? (
          <div className="mt-4">
            <RangeBar
              dots={set.map((price) => ({ value: statPrice(price), kind: price.kind === "quoted" ? "quoted" : "paid" }))}
              median={medianValue}
              quote={quote}
              band={values.length >= 10}
              typicalPlace="below"
            />
          </div>
        ) : null}
        {comparison ? <p className="mt-4 text-[18px] leading-7">{comparison}</p> : null}
      </section>
      <section className="panel mt-8 p-5">
        <span className="inline-flex size-10 items-center justify-center rounded-xl bg-field-tint text-field"><CircleHelp size={22} aria-hidden /></span>
        <h2 className="mt-4 font-display text-[24px] font-semibold">Questions to ask the shop</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5">{ask.map((item) => <li key={item}>{item}</li>)}</ul>
      </section>
      <section className="mt-8 rounded-2xl bg-field-tint p-5">
        <h2 className="font-display text-[24px] font-semibold">Help the next owner. What did you end up paying?</h2>
        <p className="mt-2 text-[18px]">Takes about a minute. Anonymous.</p>
        <Link href={`/add?repair=${repairSlug}&brand=${brand}&quote=${quote}&status=quoted`} className="mt-4 flex min-h-[52px] items-center justify-center rounded-xl bg-rust text-[18px] font-semibold text-white no-underline">Add what you paid</Link>
      </section>
      <p className="mt-4"><Link className="text-field underline" href={brand ? `/${brand}/${repairSlug}` : `/repairs/${repairSlug}`}>See the {values.length} prices behind this</Link></p>
      <p className="mt-2"><Link className="text-field underline" href="/check">Check a different quote</Link></p>
      <p className="mt-6 text-[16px] leading-6 text-muted">This compares your quote with prices owners reported. Prices change with tractor size, parts, and where you live. It is not an offer or a promise from any shop.</p>
      <p className="mt-2 text-[16px] text-muted">The link includes your quote amount.</p>
    </div>
  );
}
