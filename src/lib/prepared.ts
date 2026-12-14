import { brandContent } from "../../content/brands";
import { repairContent } from "../../content/repairs";
import { importedPrices } from "./catalog";
import { money } from "./format";
import { brandsInUse, siteFacts } from "./facts";
import { modelSearchItems, type SearchItem } from "./search";
import type { PriceRecord } from "./normalize";
import { headlinePrices, median, percentile, roundStat, statPrice } from "./stats";

export type PopularRow = {
  href: string;
  slug: string;
  name: string;
  count: number;
  low: number;
  high: number;
  p25: number;
  p75: number;
  mid: number;
  typical: string;
  band: string;
};

function popularRows(all: PriceRecord[]): PopularRow[] {
  const groups = new Map<string, PriceRecord[]>();
  for (const price of all) {
    if (price.brandSlug === "unknown") continue;
    const key = `${price.brandSlug}/${price.repairSlug}`;
    const list = groups.get(key);
    if (list) list.push(price);
    else groups.set(key, [price]);
  }
  return [...groups.entries()]
    .map(([key, rows]) => {
      const head = headlinePrices(rows).rows;
      const values = head.map(statPrice).sort((a, b) => a - b);
      const mid = values.length ? median(values) : 0;
      return {
        href: `/${key}`,
        slug: rows[0]?.repairSlug ?? "",
        name: `${rows[0]?.brand ?? ""} ${rows[0]?.repair.toLowerCase() ?? ""}`.trim(),
        count: head.length,
        low: values[0] ?? 0,
        high: values[values.length - 1] ?? 0,
        p25: values.length ? percentile(values, 0.25) : 0,
        p75: values.length ? percentile(values, 0.75) : 0,
        mid,
        typical: head.length >= 5 ? money(roundStat(mid)) : "—",
        band: head.length >= 10 ? `${money(roundStat(percentile(values, 0.25)))}–${money(roundStat(percentile(values, 0.75)))}` : "—",
      };
    })
    .filter((row) => row.count >= 5)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
}

export type RepairIndexRow = {
  slug: string;
  name: string;
  count: number;
  low: number;
  high: number;
  p25: number;
  p75: number;
  mid: number;
  typical: string | null;
  band: string | null;
};

function repairIndex(all: PriceRecord[]): RepairIndexRow[] {
  return repairContent.map((repair) => {
    const rows = headlinePrices(all.filter((price) => price.repairSlug === repair.slug)).rows;
    const values = rows.map(statPrice).sort((a, b) => a - b);
    const mid = values.length ? median(values) : 0;
    return {
      slug: repair.slug,
      name: repair.name,
      count: rows.length,
      low: values[0] ?? 0,
      high: values[values.length - 1] ?? 0,
      p25: values.length ? percentile(values, 0.25) : 0,
      p75: values.length ? percentile(values, 0.75) : 0,
      mid,
      typical: rows.length >= 5 ? money(roundStat(mid)) : null,
      band: rows.length >= 10 ? `${money(roundStat(percentile(values, 0.25)))}–${money(roundStat(percentile(values, 0.75)))}` : null,
    };
  });
}

const seed = importedPrices();

/** Built once from the bundled prices. Plain data, no Promise. */
export const prepared = {
  facts: siteFacts(seed),
  brands: brandsInUse(seed),
  popular: popularRows(seed),
  repairs: repairIndex(seed),
  search: [
    ...repairContent.map((repair) => ({ kind: "repair" as const, label: repair.name, href: `/repairs/${repair.slug}`, aliases: repair.aliases })),
    ...brandContent.map((brand) => ({ kind: "brand" as const, label: brand.name, href: `/${brand.slug}`, aliases: [brand.slug, ...(brand.aliases ?? [])] })),
    ...modelSearchItems(seed),
  ] satisfies SearchItem[],
};
