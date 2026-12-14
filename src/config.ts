/**
 * The site name and domain live in this one value.
 * Change them here when the product name changes. Nothing else hard-codes them.
 */
export const site = {
  name: "TractorRepairCost",
  domain: "tractorrepaircost.com",
  /**
   * A repair page is created only when it has at least this many whole-job
   * prices (price type total). Override with MIN_PRICES.
   */
  minPrices: 5,
  /** Below this many whole-job prices, the page says the sample is still thin. */
  honestBelow: 15,
  /**
   * Affiliate parts links. Empty hides the links and leaves the box in place.
   * Set repairSlug to show a link on one repair only; omit it to show on every page.
   */
  partsLinks: [] as { label: string; href: string; repairSlug?: string }[],
  /** Placeholder ad. Set enabled to false to remove the slot. */
  adSlot: { enabled: true, label: "Ad" },
} as const;

export const siteOrigin = `https://${site.domain}`;

export function minPrices(): number {
  const raw = process.env.MIN_PRICES?.trim() ?? "";
  if (raw === "") return site.minPrices;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > 1000) return site.minPrices;
  return value;
}

export function partsLinksFor(repairSlug: string): { label: string; href: string }[] {
  return site.partsLinks.filter((link) => link.repairSlug === undefined || link.repairSlug === repairSlug);
}
