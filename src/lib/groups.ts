import type { PriceRecord } from "./normalize";

export type RepairGroup = {
  brand: string;
  brandSlug: string;
  repair: string;
  repairSlug: string;
  prices: PriceRecord[];
  scope: "brand" | "all";
};

export const UNKNOWN_BRAND_SLUG = "unknown";

export function totalJobPrices(prices: PriceRecord[]): PriceRecord[] {
  return prices.filter((price) => price.priceType === "total");
}

export function groupPath(group: RepairGroup): string {
  return group.scope === "all" ? `/repairs/${group.repairSlug}` : `/${group.brandSlug}/${group.repairSlug}`;
}

export function groupPages(prices: PriceRecord[], minimum: number): RepairGroup[] {
  const brandPages = new Map<string, RepairGroup>();
  const allPages = new Map<string, RepairGroup>();
  for (const price of prices) {
    push(allPages, price.repairSlug, price, {
      brand: "All brands",
      brandSlug: "all",
      repair: price.repair,
      repairSlug: price.repairSlug,
      scope: "all",
    });
    if (price.brandSlug === UNKNOWN_BRAND_SLUG) continue;
    push(brandPages, `${price.brandSlug}/${price.repairSlug}`, price, {
      brand: price.brand,
      brandSlug: price.brandSlug,
      repair: price.repair,
      repairSlug: price.repairSlug,
      scope: "brand",
    });
  }
  const pages = [...brandPages.values(), ...allPages.values()].filter(
    (group) => totalJobPrices(group.prices).length >= minimum,
  );
  for (const group of pages) {
    group.prices.sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || b.price - a.price);
  }
  return pages.sort(
    (a, b) =>
      totalJobPrices(b.prices).length - totalJobPrices(a.prices).length ||
      a.repair.localeCompare(b.repair) ||
      a.brand.localeCompare(b.brand),
  );
}

function push(
  map: Map<string, RepairGroup>,
  key: string,
  price: PriceRecord,
  seed: Omit<RepairGroup, "prices">,
): void {
  const existing = map.get(key);
  if (existing) {
    existing.prices.push(price);
    return;
  }
  map.set(key, { ...seed, prices: [price] });
}
