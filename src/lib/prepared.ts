import { brandContent } from "../../content/brands";
import { repairContent, repairContentBySlug } from "../../content/repairs";
import { repairLabel } from "./seo";
import { modelPageKeys, sitemapModelKeys } from "./slugs";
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
        typical: head.length >= 5 ? money(roundStat(mid)) : "-",
        band: head.length >= 10 ? `${money(roundStat(percentile(values, 0.25)))}–${money(roundStat(percentile(values, 0.75)))}` : "-",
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

/** Repair types from the content list plus any other type that has 3+ whole-job prices in the data. */
export function repairTypes(all: PriceRecord[]): { slug: string; name: string }[] {
  const known = new Set(repairContent.map((repair) => repair.slug));
  const extra = new Map<string, { slug: string; name: string; count: number }>();
  for (const price of all) {
    if (known.has(price.repairSlug) || price.repairSlug === "other" || price.brandSlug === "unknown") continue;
    const current = extra.get(price.repairSlug) ?? { slug: price.repairSlug, name: price.repair, count: 0 };
    if (price.priceType === "total" && price.provider !== "diy") current.count += 1;
    extra.set(price.repairSlug, current);
  }
  return [
    ...repairContent.map((repair) => ({ slug: repair.slug, name: repair.name })),
    ...[...extra.values()].filter((item) => item.count >= 3).sort((a, b) => b.count - a.count).map(({ slug, name }) => ({ slug, name })),
  ];
}

function repairIndex(all: PriceRecord[]): RepairIndexRow[] {
  return repairTypes(all).map((repair) => {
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

/** Extra links for the home page: the brand and repair pages with the most prices, and the busiest models. */
function hubLinks(all: PriceRecord[]) {
  const groups = new Map<string, PriceRecord[]>();
  for (const price of all) {
    if (price.brandSlug === "unknown" || price.repairSlug === "other") continue;
    const key = `${price.brandSlug}/${price.repairSlug}`;
    const list = groups.get(key);
    if (list) list.push(price);
    else groups.set(key, [price]);
  }
  const combos = [...groups.entries()]
    .map(([key, rows]) => ({ href: `/${key}`, label: `${rows[0]?.brand ?? ""} ${repairLabel(rows[0]?.repairSlug ?? "", rows[0]?.repair ?? "")}`.trim(), count: headlinePrices(rows).rows.length }))
    .filter((item) => item.count >= 5)
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, 12);
  const models = sitemapModelKeys(all)
    .map((key) => {
      const [brandSlug, , slug] = key.split("/");
      const rows = all.filter((price) => price.brandSlug === brandSlug && price.model && price.model.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 40) === slug);
      return { href: `/${key}`, label: `${rows[0]?.brand ?? ""} ${rows[0]?.model ?? ""}`.trim(), count: rows.length };
    })
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, 10);
  return { combos, models };
}

const seed = importedPrices();

/** Built once from the bundled prices. Plain data, no Promise. */
export const prepared = {
  facts: siteFacts(seed),
  brands: brandsInUse(seed),
  popular: popularRows(seed),
  hub: hubLinks(seed),
  repairs: repairIndex(seed),
  search: [
    ...repairTypes(seed).map((repair) => ({ kind: "repair" as const, label: repair.name, href: `/repairs/${repair.slug}`, aliases: repairContentBySlug(repair.slug)?.aliases ?? [] })),
    ...brandContent.map((brand) => ({ kind: "brand" as const, label: brand.name, href: `/${brand.slug}`, aliases: [brand.slug, ...(brand.aliases ?? [])] })),
    ...modelSearchItems(seed, modelPageKeys(seed)),
  ] satisfies SearchItem[],
};
