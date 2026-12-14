import type { PriceKind, PriceType, Provider } from "./normalize";

const moneyFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function sourceHost(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function money(value: number): string {
  return moneyFormat.format(value);
}

export function moneyRange(low: number, high: number | null): string {
  if (high !== null && high > low) return `${money(low)}–${money(high)}`;
  return money(low);
}

export function pricesWord(count: number): string {
  return count === 1 ? "1 price" : `${count} prices`;
}

export function providerLabel(provider: Provider | null): string | null {
  if (provider === "dealer") return "Dealer";
  if (provider === "independent") return "Independent shop";
  if (provider === "diy") return "Owner did it";
  return null;
}

/** Owner submissions show only the kind of work, never a shop name. */
export function publicWorkLabel(origin: "forum" | "owner", provider: Provider | null): string | null {
  if (origin === "owner") {
    if (provider === "dealer") return "Dealer";
    if (provider === "independent") return "Independent";
    if (provider === "diy") return "DIY";
    return null;
  }
  return providerLabel(provider);
}

export function kindLabel(kind: PriceKind): string | null {
  if (kind === "paid") return "Paid";
  if (kind === "quoted") return "Quote";
  return null;
}

export function priceTypeLabel(type: PriceType): string | null {
  if (type === "labor") return "labor only";
  if (type === "parts") return "parts only";
  return null;
}

const STATE_NAMES: Record<string, string> = {
  al: "Alabama",
  ak: "Alaska",
  az: "Arizona",
  ar: "Arkansas",
  ca: "California",
  co: "Colorado",
  ct: "Connecticut",
  de: "Delaware",
  fl: "Florida",
  ga: "Georgia",
  hi: "Hawaii",
  id: "Idaho",
  il: "Illinois",
  in: "Indiana",
  ia: "Iowa",
  ks: "Kansas",
  ky: "Kentucky",
  la: "Louisiana",
  me: "Maine",
  md: "Maryland",
  ma: "Massachusetts",
  mi: "Michigan",
  mn: "Minnesota",
  ms: "Mississippi",
  mo: "Missouri",
  mt: "Montana",
  ne: "Nebraska",
  nv: "Nevada",
  nh: "New Hampshire",
  nj: "New Jersey",
  nm: "New Mexico",
  ny: "New York",
  nc: "North Carolina",
  nd: "North Dakota",
  oh: "Ohio",
  ok: "Oklahoma",
  or: "Oregon",
  pa: "Pennsylvania",
  ri: "Rhode Island",
  sc: "South Carolina",
  sd: "South Dakota",
  tn: "Tennessee",
  tx: "Texas",
  ut: "Utah",
  vt: "Vermont",
  va: "Virginia",
  wa: "Washington",
  wv: "West Virginia",
  wi: "Wisconsin",
  wy: "Wyoming",
  dc: "District of Columbia",
};

/** State only. A zip code stays off the public page. */
export function publicRegion(raw: string | null): string | null {
  if (!raw) return null;
  const text = raw.trim();
  if (!text || /^\d{5}(?:-\d{4})?$/.test(text)) return null;
  const lower = text.toLowerCase();
  const fromCode = STATE_NAMES[lower];
  if (fromCode) return fromCode;
  for (const name of Object.values(STATE_NAMES)) {
    if (name.toLowerCase() === lower) return name;
  }
  for (const name of Object.values(STATE_NAMES)) {
    if (lower.includes(name.toLowerCase())) return name;
  }
  const codes = text.match(/\b[A-Za-z]{2}\b/g) ?? [];
  for (const code of codes) {
    const name = STATE_NAMES[code.toLowerCase()];
    if (name) return name;
  }
  return null;
}

export function plainText(raw: string, max: number): string {
  return raw.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, max);
}

export function safeHttp(url: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function yearSpan(years: number[]): string | null {
  if (years.length === 0) return null;
  const oldest = Math.min(...years);
  const newest = Math.max(...years);
  return oldest === newest ? String(oldest) : `${oldest}–${newest}`;
}
