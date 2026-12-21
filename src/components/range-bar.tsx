"use client";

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
  band?: boolean;
  showDots?: boolean;
}) {
  const span = Math.max(max - min, 1);
  const axisMin = min - span * 0.08;
  const axisMax = max + span * 0.08;
  const showBand = band && p25 !== undefined && p75 !== undefined;
  const left = showBand ? place(p25 ?? min, axisMin, axisMax) : 0;
  const right = showBand ? place(p75 ?? max, axisMin, axisMax) : 0;
  const mid = median === undefined ? null : place(median, axisMin, axisMax);
  const above = quote !== undefined && quote > max;
  const below = quote !== undefined && quote < min;
  const pin = quote === undefined ? null : place(Math.min(max, Math.max(min, quote)), axisMin, axisMax);
  const typical = median === undefined ? null : money(roundStat(median));
  // When the typical price equals the lowest or highest price, its label would repeat that end label, so show it at that end instead.
  const typicalAtMin = typical !== null && typical === money(min);
  const typicalAtMax = typical !== null && typical === money(max);
  const quoteText = quote === undefined ? "" : above ? `Your quote ${money(quote)} (above range)` : below ? `Your quote ${money(quote)} (below range)` : `Your quote ${money(quote)}`;
  const label = showBand
    ? `Prices range from ${money(min)} to ${money(max)}; most between ${money(roundStat(p25 ?? min))} and ${money(roundStat(p75 ?? max))}; typical ${typical}`
    : `Prices range from ${money(min)} to ${money(max)}`;

  return (
    <div className={compact ? "w-full max-w-40" : "w-full min-w-0"}>
      <div className="relative" role="img" aria-label={quote === undefined ? label : `${label}. ${quoteText}.`} data-testid="range-bar" data-range-chart="">
        {pin !== null ? (
          <div className="absolute -top-8 z-10 max-w-full" style={pin > 72 || above ? { right: 0 } : pin < 28 || below ? { left: 0 } : { left: `${pin}%`, transform: "translateX(-50%)" }}>
            <span className="inline-flex h-6 items-center bg-signal-600 px-1.5 text-[14px] font-semibold whitespace-nowrap text-white">
              {below ? <span aria-hidden className="mr-1 border-y-4 border-r-4 border-y-transparent border-r-white" /> : null}
              {quoteText}
              {above ? <span aria-hidden className="ml-1 border-y-4 border-l-4 border-y-transparent border-l-white" /> : null}
            </span>
          </div>
        ) : null}
        <div className={`relative ${compact ? "h-1.5" : "mt-9 h-3"} rounded-[2px] bg-n-200`}>
          {showBand ? <div className="absolute inset-y-0 bg-brand-600" style={{ left: `${left}%`, width: `${Math.max(right - left, 1)}%` }} /> : null}
          {prices.map((price, index) => (
            <span
              key={`${price.value}-${index}`}
              className={`absolute bottom-0 w-0.5 ${price.kind === "paid" ? "h-3 bg-ink" : "h-3 border border-ink bg-white"}`}
              style={{ left: `${place(price.value, axisMin, axisMax)}%` }}
            />
          ))}
          {mid !== null && showBand && !compact ? <span className="absolute top-1/2 z-[1] h-5 w-[3px] -translate-x-1/2 -translate-y-1/2 bg-ink" style={{ left: `${mid}%` }} /> : null}
          {pin !== null ? <span className="absolute top-1/2 z-[2] h-8 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-signal-600" style={{ left: `${pin}%` }} /> : null}
        </div>
        {compact ? null : (
          <div className="mt-2 flex justify-between gap-3 text-[14px] font-medium text-n-700 tabular-nums">
            <span>{typicalAtMin ? `Typical ${typical}` : money(min)}</span>
            {typical && !typicalAtMin && !typicalAtMax ? <span>Typical {typical}</span> : <span />}
            <span>{typicalAtMax && !typicalAtMin ? `Typical ${typical}` : typicalAtMin && typicalAtMax ? "" : money(max)}</span>
          </div>
        )}
      </div>
    </div>
  );
}
