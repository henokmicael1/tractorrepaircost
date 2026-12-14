import { money } from "@/lib/format";
import { roundStat } from "@/lib/stats";

export function RangeBar({
  values,
  low,
  high,
  median,
  bandLow,
  bandHigh,
  quote,
}: {
  values: number[];
  low: number;
  high: number;
  median: number;
  bandLow: number;
  bandHigh: number;
  quote?: number;
}) {
  const span = Math.max(high - low, 1);
  const x = (value: number) => Math.min(100, Math.max(0, ((value - low) / span) * 100));
  const rows = new Map<number, number>();
  const dots = values.map((value) => {
    const slot = Math.round(x(value));
    const row = rows.get(slot) ?? 0;
    rows.set(slot, row + 1);
    return { value, left: x(value), row: Math.min(row, 2) };
  });
  const label = `Prices from ${money(low)} to ${money(high)}. Typical ${money(roundStat(median))}. Most between ${money(roundStat(bandLow))} and ${money(roundStat(bandHigh))}.`;
  return (
    <div>
      <div className="relative mt-8 h-16" role="img" aria-label={label}>
        <div className="absolute left-0 right-0 top-6 h-4 rounded-full bg-soil" />
        <div
          className="absolute top-6 h-4 bg-field"
          style={{ left: `${x(bandLow)}%`, width: `${Math.max(x(bandHigh) - x(bandLow), 2)}%` }}
        />
        {dots.map((dot, index) => (
          <span
            key={`${dot.value}-${index}`}
            className="absolute size-2.5 rounded-full bg-ink/40"
            style={{ left: `calc(${dot.left}% - 5px)`, top: `${8 + dot.row * 14}px` }}
          />
        ))}
        <span className="absolute top-2 h-7 w-1 bg-ink" style={{ left: `calc(${x(median)}% - 2px)` }} />
        {quote !== undefined ? (
          <span
            className="absolute top-3 size-4 rotate-45 bg-rust"
            style={{ left: `calc(${x(quote)}% - 8px)` }}
            aria-hidden
          />
        ) : null}
      </div>
      <div className="mt-2 flex justify-between gap-4 text-[16px] leading-6 text-muted">
        <span>Lowest {money(low)}</span>
        <span>Highest {money(high)}</span>
      </div>
    </div>
  );
}
