import { money } from "@/lib/format";
import { chartAxis, percentile, roundStat } from "@/lib/stats";

export type PriceDot = { value: number; kind?: "paid" | "quoted" | "reported" };

function labelBox(percent: number, top: number): { left?: number | string; right?: number; top: number; transform?: string } {
  if (percent > 62) return { right: 0, top };
  if (percent < 28) return { left: 0, top };
  return { left: `${percent}%`, top, transform: "translateX(-50%)" };
}

function percentOf(value: number, low: number, high: number): number {
  if (high === low) return 50;
  return Math.min(100, Math.max(0, ((value - low) / (high - low)) * 100));
}

export function RangeBar({
  dots,
  median,
  quote,
  band = false,
  typicalPlace = "above",
}: {
  dots: PriceDot[];
  median: number;
  quote?: number;
  band?: boolean;
  typicalPlace?: "above" | "below";
}) {
  const sorted = [...dots.map((dot) => dot.value)].sort((a, b) => a - b);
  const scale = chartAxis(sorted, quote);
  const low = sorted[0] ?? 0;
  const high = sorted[sorted.length - 1] ?? 0;
  const xOf = (value: number) => percentOf(Math.min(Math.max(value, scale.axisLow), scale.axisHigh), scale.axisLow, scale.axisHigh);
  const onAxis = dots.filter((dot) => dot.value <= scale.axisHigh && dot.value >= scale.axisLow);
  const bandLow = percentile(sorted, 0.25);
  const bandHigh = percentile(sorted, 0.75);
  const bandLeft = xOf(Math.min(bandLow, bandHigh));
  const bandWidth = Math.max(xOf(Math.max(bandLow, bandHigh)) - bandLeft, 0);
  const medianX = xOf(median);
  const typical = money(roundStat(median));
  const pinnedTop = scale.pinned[scale.pinned.length - 1];
  const higher = scale.pinned.length > 0 && pinnedTop !== undefined ? `${scale.pinned.length} higher: ${money(pinnedTop)}` : null;
  const quoteX = quote === undefined ? null : xOf(quote);
  const label = `Prices from ${money(low)} to ${money(high)}. Typical ${typical}.${quote !== undefined ? ` Your quote ${money(quote)}.` : ""}${higher ? ` ${higher}.` : ""}`;

  return (
    <div data-range-chart="true">
      <div className="relative h-[88px]" role="img" aria-label={label}>
        {band ? (
          <div className="absolute h-3 rounded-full bg-field-tint" style={{ top: 34, left: `${bandLeft}%`, width: `${bandWidth}%` }} />
        ) : null}
        <div className="absolute right-0 left-0 h-0.5 bg-line-strong" style={{ top: 40 }} />
        {onAxis.map((dot, index) => (
          <span
            key={`${dot.value}-${index}`}
            className={dot.kind === "quoted" ? "absolute size-3 rounded-full border-2 border-ink bg-card" : "absolute size-3 rounded-full bg-ink"}
            style={{ left: `${xOf(dot.value)}%`, top: 40, transform: "translate(-50%, -50%)" }}
          />
        ))}
        <span className="absolute w-0.5 bg-ink" style={{ left: `${medianX}%`, top: 24, height: 32, transform: "translateX(-50%)" }} />
        <span
          className="absolute text-[16px] font-semibold leading-6 whitespace-nowrap"
          style={labelBox(medianX, typicalPlace === "above" ? 0 : 60)}
        >
          {typical}
        </span>
        {quoteX !== null && quote !== undefined ? (
          <>
            <span className="absolute size-3.5 rotate-45 bg-rust" style={{ left: `${quoteX}%`, top: 40, transform: "translate(-50%, -50%)" }} />
            <span className="absolute text-[16px] font-semibold leading-6 whitespace-nowrap text-rust" style={labelBox(quoteX, 0)}>
              Your quote {money(quote)}
            </span>
          </>
        ) : null}
        {higher ? <span className="absolute right-0 bottom-0 text-[16px] leading-6 whitespace-nowrap">{higher}</span> : null}
      </div>
      <div className="mt-1 flex justify-between gap-4 text-[16px] leading-6 text-muted">
        <span>Lowest {money(low)}</span>
        <span>Highest {money(high)}</span>
      </div>
      <p className="mt-2 flex items-center gap-4 text-[16px] leading-6 text-muted">
        <span className="inline-flex items-center gap-1"><span className="inline-block size-3 rounded-full bg-ink" aria-hidden /> paid</span>
        <span className="inline-flex items-center gap-1"><span className="inline-block size-3 rounded-full border-2 border-ink bg-card" aria-hidden /> quoted</span>
      </p>
      {band ? <p className="mt-2 text-[16px] leading-6">Middle half: {money(roundStat(bandLow))}–{money(roundStat(bandHigh))}</p> : null}
    </div>
  );
}
