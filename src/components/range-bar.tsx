"use client";

import { Pop } from "@/components/ui/overlay";
import { money } from "@/lib/format";
import { roundStat } from "@/lib/stats";

export type RangePrice = { value: number; kind: "paid" | "quoted"; label: string };

function place(value: number, min: number, max: number) {
  if (max <= min) return 0;
  return Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
}

export function RangeBar({
  min,
  max,
  p25,
  p75,
  median,
  quote,
  prices = [],
  compact = false,
  showDots = false,
  band = false,
}: {
  min: number;
  max: number;
  p25?: number;
  p75?: number;
  median?: number;
  quote?: number;
  prices?: RangePrice[];
  compact?: boolean;
  showDots?: boolean;
  band?: boolean;
}) {
  const showBand = band && p25 !== undefined && p75 !== undefined;
  const left = showBand ? place(p25 ?? min, min, max) : 0;
  const right = showBand ? place(p75 ?? max, min, max) : 0;
  const mid = median === undefined ? null : place(median, min, max);
  const quotePlace = quote === undefined ? null : place(quote, min, max);
  const above = quote !== undefined && quote > max;
  const below = quote !== undefined && quote < min;
  const quoteText = quote === undefined ? "" : above ? `Your quote ${money(quote)} (above range)` : below ? `Your quote ${money(quote)} (below range)` : `Your quote ${money(quote)}`;
  const label = showBand
    ? `Prices range from ${money(min)} to ${money(max)}; most between ${money(p25 ?? min)} and ${money(p75 ?? max)}; typical ${money(median ?? min)}`
    : `Prices range from ${money(min)} to ${money(max)}`;
  const lanes = showDots ? assignLanes(prices, min, max) : [];

  return (
    <div className={compact ? "w-40 max-w-full" : "w-full min-w-0"}>
      {showBand && !compact ? <p className="mb-1 text-[14px] font-medium text-n-700">Most owners paid {money(roundStat(p25 ?? min))}–{money(roundStat(p75 ?? max))}</p> : null}
        <div className="relative" role="img" aria-label={quote === undefined ? label : `${label}. ${quoteText}.`} data-testid="range-bar" data-range-chart="">
          {quotePlace !== null ? (
          <div className="absolute -top-7 z-10 max-w-full" style={quotePlace > 72 || above ? { right: 0 } : quotePlace < 28 || below ? { left: 0 } : { left: `${quotePlace}%`, transform: "translateX(-50%)" }}>
            <span className="inline-flex h-[22px] items-center bg-signal-600 px-1.5 text-[13px] font-semibold whitespace-nowrap text-white">
              {quoteText}
              {above || below ? <span aria-hidden className={above ? "ml-1 border-y-4 border-l-4 border-y-transparent border-l-white" : "mr-1 border-y-4 border-r-4 border-y-transparent border-r-white"} /> : null}
            </span>
          </div>
        ) : null}
        <div className={`relative ${compact ? "h-1.5" : "mt-8 h-3"} rounded-[2px] bg-n-200`}>
          {showBand ? <div className="absolute inset-y-0 bg-brand-600" style={{ left: `${left}%`, width: `${Math.max(right - left, 1)}%` }} /> : null}
          {mid !== null && showBand && !compact ? <div className="absolute top-1/2 h-7 w-[3px] -translate-x-1/2 -translate-y-1/2 bg-ink" style={{ left: `${mid}%` }} /> : null}
          {quotePlace !== null ? <div className="absolute top-1/2 h-11 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-signal-600" style={{ left: `${above ? 100 : below ? 0 : quotePlace}%` }} /> : null}
          {compact ? null : (
            <>
              <span className="absolute -bottom-1 left-0 h-5 w-0.5 bg-n-600" />
              <span className="absolute -bottom-1 right-0 h-5 w-0.5 bg-n-600" />
            </>
          )}
        </div>
        {compact ? null : (
          <div className="mt-2 flex justify-between text-[14px] font-medium text-n-700 tabular-nums">
            <span>{money(min)}</span>
            <span>{money(max)}</span>
          </div>
        )}
        {showDots && lanes.length > 0 ? (
          <div className="relative mt-3 h-10">
            {lanes.map((dot, index) => (
              <Pop.Root key={`${dot.value}-${index}`}>
                <Pop.Trigger
                  className="absolute size-11 -translate-x-1/2"
                  style={{ left: `${dot.x}%`, top: dot.lane * 10 }}
                  aria-label={dot.label}
                >
                  <span className={`mx-auto mt-1.5 block size-2 rounded-full ${dot.kind === "paid" ? "bg-ink" : "border-[1.5px] border-ink bg-white"}`} />
                </Pop.Trigger>
                <Pop.Portal>
                  <Pop.Content className="z-50 rounded-[6px] border border-n-200 bg-white px-3 py-2 text-[14px] shadow-[0_8px_24px_rgba(16,22,28,0.16)]">{dot.label}</Pop.Content>
                </Pop.Portal>
              </Pop.Root>
            ))}
          </div>
        ) : null}
        {showDots ? <p className="text-[14px] text-n-600">Filled dots were paid. Open dots were quoted. Tap a dot for the price.</p> : null}
      </div>
    </div>
  );
}

function assignLanes(prices: RangePrice[], min: number, max: number) {
  const last = [-100, -100, -100];
  return [...prices]
    .sort((a, b) => a.value - b.value)
    .map((price) => {
      const x = place(price.value, min, max);
      let lane = 0;
      for (let index = 0; index < 3; index += 1) {
        if (x - (last[index] ?? -100) >= 6) {
          lane = index;
          break;
        }
        lane = index;
      }
      last[lane] = x;
      return { ...price, x, lane };
    });
}
