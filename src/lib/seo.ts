import { money } from "./format";
import { roundStat } from "./stats";

export function priceMeta(subject: string, rows: number[], tier: string): { title: string; description: string } {
  const mid = rows[Math.floor((rows.length - 1) / 2)] ?? 0;
  const showTypical = rows.length >= 5 && tier !== "none" && tier !== "too-few" && tier !== "few";
  const title = showTypical
    ? `${subject} cost: ${money(roundStat(mid))} typical (${rows.length} real prices)`
    : `${subject} cost: ${rows.length} real prices`;
  const description = showTypical
    ? `${rows.length} prices for a ${subject.toLowerCase()}. Typical: ${money(roundStat(mid))}. Each price links to its source.`
    : `Prices for a ${subject.toLowerCase()}. Each price links to its source.`;
  return { title, description };
}
