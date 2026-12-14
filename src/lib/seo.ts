import { money } from "./format";
import { typicalAmount } from "./stats";

export function priceMeta(subject: string, rows: number[], tier: string): { title: string; description: string } {
  const typical = typicalAmount(rows);
  const showTypical = typical !== null && tier !== "none" && tier !== "too-few" && tier !== "few";
  const title = showTypical
    ? `${subject} cost: ${money(typical)} typical (${rows.length} real prices)`
    : `${subject} cost: ${rows.length} real prices`;
  const description = showTypical
    ? `${rows.length} prices for ${subject}. Typical: ${money(typical)}. Each price links to its source.`
    : `Prices for ${subject}. Each price links to its source.`;
  return { title, description };
}
