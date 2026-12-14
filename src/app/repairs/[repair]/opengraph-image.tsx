import { priceCardImage } from "@/lib/share-image";
import { byRepair, knownRepair, prices } from "@/lib/assemble";
import { money } from "@/lib/format";
import { headlinePrices, roundStat, statPrice } from "@/lib/stats";

export const alt = "Repair price";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ repair: string }> }) {
  const { repair } = await params;
  const all = await prices();
  const info = knownRepair(repair, all);
  const rows = headlinePrices(byRepair(all, repair)).rows.map(statPrice).sort((a, b) => a - b);
  const mid = rows[Math.floor((rows.length - 1) / 2)] ?? 0;
  const name = info?.name ?? "Repair";
  return priceCardImage(name, rows.length >= 5 ? money(roundStat(mid)) : "Collecting prices", `${rows.length} real prices`);
}
