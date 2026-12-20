import { money } from "./format";

/** "Kubota dealer (shared on Reddit)" instead of "(Reddit poster) Kubota dealer". */
export function shopLabel(shop: string, provider: string): string {
  const match = shop.match(/^\((.+?)\s+poster\)\s*(.*)$/i);
  if (!match) return shop;
  const forum = match[1] ?? "";
  let rest = (match[2] ?? "").trim();
  const kind = provider === "dealer" ? "dealer" : "independent shop";
  if (!rest || /^shop$/i.test(rest)) rest = provider === "dealer" ? "Dealer shop" : "Independent shop";
  else if (/independent$/i.test(rest)) rest = rest + " shop";
  else if (!/dealer|shop|independent/i.test(rest)) rest = rest + " " + kind;
  rest = rest.charAt(0).toUpperCase() + rest.slice(1);
  return rest + " (shared on " + forum + ")";
}

const rateTypes: Record<string, string> = { shop: "In the shop", field: "Field call", mobile: "Mobile service" };
export function rateTypeLabel(type: string): string {
  return rateTypes[type] ?? (type ? type.charAt(0).toUpperCase() + type.slice(1) : "-");
}

/** One plain sentence comparing typical dealer and independent hourly rates. Null when either side has fewer than 3 rates. */
export function laborTakeaway(dealer: { typical: number; count: number }, independent: { typical: number; count: number }): string | null {
  if (dealer.count < 3 || independent.count < 3) return null;
  const diff = dealer.typical - independent.typical;
  if (Math.abs(diff) < 5) return "Dealers and independent shops charge about the same per hour.";
  if (diff > 0) return "Dealers charge about " + money(diff) + " more per hour than independent shops.";
  return "Independent shops charge about " + money(-diff) + " more per hour than dealers.";
}

export type TakeawayRow = { name: string; count: number; typical: number | null };

/** Most-reported repair (5+ prices) and the costliest repair among those with 10+ prices. */
export function repairsTakeaway(rows: TakeawayRow[]): { main: string; extra: string | null } | null {
  const ready = rows.filter((row) => row.count >= 5 && row.typical !== null);
  if (ready.length === 0) return null;
  const common = [...ready].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))[0]!;
  const solid = ready.filter((row) => row.count >= 10);
  const costly = [...solid].sort((a, b) => (b.typical ?? 0) - (a.typical ?? 0) || a.name.localeCompare(b.name))[0];
  const first = lower(common.name) + " is the repair owners report most, typically " + money(common.typical ?? 0) + ".";
  const main = first.charAt(0).toUpperCase() + first.slice(1);
  const extra = costly && costly.name !== common.name ? "Of repairs with 10 or more prices, the costliest is " + lower(costly.name) + ", at about " + money(costly.typical ?? 0) + "." : null;
  return { main, extra };
}

function lower(name: string): string {
  return name.replace(/\b([A-Z][a-z]+)\b/g, (word) => word.toLowerCase()).replace(/\bhst\b/gi, "HST").replace(/\b(dpf|def|egr)\b/gi, (w) => w.toUpperCase());
}
