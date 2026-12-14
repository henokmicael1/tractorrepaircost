import Link from "next/link";
import { money } from "@/lib/format";
import type { QuoteBand } from "@/lib/stats";
import { SharePrompt } from "./share-prompt";

export function QuoteResult({
  band,
  share,
  quote,
  typical,
  count,
  years,
  repairHref,
  shareHref,
  brand,
  repair,
}: {
  band: QuoteBand;
  share: number;
  quote: number;
  typical: number;
  count: number;
  years: string | null;
  repairHref: string;
  shareHref: string;
  brand: string;
  repair: string;
}) {
  const message = quoteMessage(band, share, quote, typical);
  return (
    <section className="mt-6 rounded-3xl border border-line bg-card p-5" aria-live="polite">
      <p className="text-sm font-bold uppercase tracking-wide text-muted">
        {brand} {repair.toLowerCase()}
      </p>
      <h2 className={`mt-1 font-serif text-3xl leading-tight ${band === "high" ? "text-orange" : "text-forest-dark"}`}>{message.title}</h2>
      <p className="mt-2 text-lg leading-snug">{message.body}</p>
      <Gauge turn={share} />
      <div className="mt-1 flex justify-between text-sm font-bold text-muted">
        <span>Lower</span>
        <span>Higher</span>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-paper px-3 py-3">
          <p className="text-sm font-bold text-muted">Your quote</p>
          <p className="font-sans text-3xl font-bold tabular-nums">{money(quote)}</p>
        </div>
        <div className="rounded-2xl bg-moss px-3 py-3">
          <p className="text-sm font-bold text-muted">Typical</p>
          <p className="font-sans text-3xl font-bold tabular-nums text-forest-dark">{money(typical)}</p>
        </div>
      </div>
      <p className="mt-4 text-muted">
        Based on {count === 1 ? "1 price" : `${count} prices`}
        {years ? ` from ${years}` : ""}.
      </p>
      <Link href={repairHref} className="mt-4 inline-flex min-h-14 w-full items-center justify-center rounded-2xl border-2 border-forest px-4 text-lg font-bold text-forest">
        See the prices
      </Link>
      <div className="mt-5">
        <SharePrompt href={shareHref} />
      </div>
    </section>
  );
}

function quoteMessage(band: QuoteBand, share: number, quote: number, typical: number): { title: string; body: string } {
  const pct = Math.round(share * 100);
  if (band === "high" && share >= 0.999) {
    return {
      title: "Higher than every price we have",
      body: `Your quote is ${money(quote)}. Every price owners shared is lower. The typical price is ${money(typical)}. Ask what is included, or get a second price.`,
    };
  }
  if (band === "high") {
    return {
      title: `Higher than ${pct}% of owners`,
      body: "Most owners paid less than your quote. Ask the shop what is included, or get a second price.",
    };
  }
  if (band === "low" && share <= 0.001) {
    return {
      title: "Lower than every price we have",
      body: `Your quote is under every price owners shared. The typical price is ${money(typical)}. A low price can be a good deal. Ask what is included.`,
    };
  }
  if (band === "low") {
    return {
      title: "Below typical",
      body: `Your quote is lower than most prices owners shared. The typical price is ${money(typical)}. A low price can be a good deal. Ask what is included.`,
    };
  }
  return {
    title: "Typical",
    body: `Your quote sits with most prices owners shared. The typical price is ${money(typical)}.`,
  };
}

function Gauge({ turn }: { turn: number }) {
  const clamped = Math.min(1, Math.max(0, turn));
  return (
    <div className="gauge" style={{ ["--turn" as string]: String(clamped) }} aria-hidden="true">
      <div className="gauge-face" />
      <div className="gauge-hole" />
      <div className="gauge-needle" />
      <div className="gauge-cap" />
    </div>
  );
}
