import { createHash } from "node:crypto";

export type PriceKind = "paid" | "quoted" | "unclear";
export type Provider = "dealer" | "independent" | "diy";
export type PriceType = "total" | "labor" | "parts";
export type DropReason = "brand" | "repair" | "price" | "url" | "currency";

export type PriceRecord = {
  id: string;
  brand: string;
  brandSlug: string;
  repair: string;
  repairSlug: string;
  model: string | null;
  price: number;
  priceHigh: number | null;
  priceType: PriceType;
  kind: PriceKind;
  provider: Provider | null;
  year: number | null;
  month?: number | null;
  region: string | null;
  sourceName: string;
  sourceUrl: string | null;
  verified: boolean;
  origin: "forum" | "owner";
};

const BRANDS: { name: string; slug: string; aliases: string[] }[] = [
  { name: "Kubota", slug: "kubota", aliases: ["kubota"] },
  { name: "John Deere", slug: "john-deere", aliases: ["john deere", "deere", "jd"] },
  { name: "New Holland", slug: "new-holland", aliases: ["new holland", "newholland", "ford new holland"] },
  { name: "Kioti", slug: "kioti", aliases: ["kioti"] },
  { name: "Mahindra", slug: "mahindra", aliases: ["mahindra"] },
  { name: "Massey Ferguson", slug: "massey-ferguson", aliases: ["massey ferguson", "massey", "mf"] },
  { name: "Case IH", slug: "case-ih", aliases: ["case ih", "caseih", "case"] },
  { name: "Yanmar", slug: "yanmar", aliases: ["yanmar"] },
  { name: "LS", slug: "ls", aliases: ["ls", "ls tractor", "ls-tractor"] },
  { name: "TYM", slug: "tym", aliases: ["tym"] },
  { name: "Branson", slug: "branson", aliases: ["branson"] },
  { name: "McCormick", slug: "mccormick", aliases: ["mccormick"] },
  { name: "Zetor", slug: "zetor", aliases: ["zetor"] },
];

const REPAIRS: { label: string; slug: string; aliases: string[] }[] = [
  { label: "Clutch replacement", slug: "clutch-replacement", aliases: ["clutch", "clutch replacement", "clutch replacement cost"] },
  { label: "Loader cylinder reseal", slug: "loader-cylinder-reseal", aliases: ["loader cylinder reseal", "loader cylinder"] },
  { label: "Hydraulic cylinder reseal", slug: "hydraulic-cylinder-reseal", aliases: ["hydraulic cylinder reseal", "hydraulic cylinder"] },
  {
    label: "Hydrostatic transmission",
    slug: "hydrostatic-transmission",
    aliases: ["hydrostatic trans", "hydrostatic transmission", "hst hydrostatic", "hst", "hydrostatic", "hydro"],
  },
  { label: "Injectors", slug: "injectors", aliases: ["injector fuel injection", "injector", "injectors", "fuel injector", "fuel injection"] },
  { label: "Hydraulic pump", slug: "hydraulic-pump", aliases: ["hydraulic pump"] },
  { label: "Brakes", slug: "brakes", aliases: ["brake", "brakes"] },
  { label: "Front axle seal", slug: "front-axle-seal", aliases: ["front axle seal"] },
  { label: "Head gasket", slug: "head-gasket", aliases: ["head gasket"] },
  { label: "Starter and alternator", slug: "starter-and-alternator", aliases: ["starter alternator", "starter or alternator", "starter", "alternator"] },
  { label: "DPF, DEF and EGR (emissions)", slug: "dpf-def-egr-emissions", aliases: ["dpf def egr", "dpf", "def", "egr", "emissions", "emissions system"] },
  { label: "Engine rebuild", slug: "engine-rebuild", aliases: ["engine rebuild"] },
  { label: "Fuel system", slug: "fuel-system", aliases: ["fuel system other", "fuel system"] },
  { label: "Tires", slug: "tires", aliases: ["tire", "tires"] },
  { label: "Cooling system", slug: "cooling-system", aliases: ["radiator cooling", "radiator", "cooling"] },
  { label: "Front axle and steering", slug: "front-axle-and-steering", aliases: ["front axle steering", "front axle or steering", "front axle and steering"] },
  { label: "Transmission and rear end", slug: "transmission-and-rear-end", aliases: ["transmission rearend", "transmission", "rear end", "transmission and rear end"] },
  { label: "PTO", slug: "pto", aliases: ["pto"] },
];

const BAD_NAME = new Set([
  "",
  "unknown",
  "n/a",
  "na",
  "none",
  "unspecified",
  "other",
  "misc",
  "miscellaneous",
  "?",
  "-",
  "brand",
  "repair",
]);

const ACRONYMS = new Set(["pto", "def", "dpf", "egr", "hst"]);

export function listBrands(): { name: string; slug: string }[] {
  return BRANDS.map((brand) => ({ name: brand.name, slug: brand.slug }));
}

export function listRepairs(): { name: string; slug: string }[] {
  return REPAIRS.map((repair) => ({ name: repair.label, slug: repair.slug }));
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function keyOf(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[_/]+/g, " ")
    .replace(/-/g, " ")
    .replace(/[.'’]+/g, "")
    .replace(/\s+/g, " ");
}

function titleToken(word: string): string {
  if (ACRONYMS.has(word) || word.length <= 3) return word.toUpperCase();
  return word.charAt(0).toUpperCase() + word.slice(1);
}

export function canonicalizeBrand(input: string): { name: string; slug: string } | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const direct = BRANDS.find((brand) => brand.slug === trimmed);
  if (direct) return { name: direct.name, slug: direct.slug };
  const key = keyOf(trimmed);
  if (key === "unknown") return { name: "Unknown", slug: "unknown" };
  if (BAD_NAME.has(key)) return null;
  const known = BRANDS.find((brand) => brand.aliases.includes(key));
  if (known) return { name: known.name, slug: known.slug };
  if (key.length < 2 || key.length > 40) return null;
  const name = key.split(" ").map(titleToken).join(" ");
  const slug = slugify(name);
  if (!slug || BAD_NAME.has(slug)) return null;
  return { name, slug };
}

export function canonicalizeRepair(input: string): { name: string; slug: string } | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const direct = REPAIRS.find((repair) => repair.slug === trimmed);
  if (direct) return { name: direct.label, slug: direct.slug };
  const key = keyOf(trimmed);
  if (key === "other repair" || key === "unknown" || key === "n/a" || key === "na" || key === "none" || key === "unspecified" || key === "misc" || key === "miscellaneous" || key === "repair") {
    return null;
  }
  const known = REPAIRS.find((repair) => repair.aliases.includes(key));
  if (known) return { name: known.label, slug: known.slug };
  if (key.length < 3 || key.length > 60) return null;
  const name = key.split(" ").map(titleToken).join(" ");
  const slug = slugify(name);
  if (!slug || slug === "other-repair") return null;
  if (slug !== "other" && BAD_NAME.has(slug)) return null;
  return { name, slug };
}

function modelUnlessItIsThePrice(model: string | null, low: number, high: number | null): string | null {
  if (!model || !/^\d+$/.test(model)) return model;
  const asNumber = Number(model);
  if (asNumber === low || asNumber === high) return null;
  return model;
}

export function cleanModel(raw: string): string | null {
  const text = raw.trim().replace(/\s+/g, " ").replace(/[.,;]+$/g, "");
  if (!text || text.length > 32) return null;
  if (/^(unknown|n\/a|na|none|model)$/i.test(text)) return null;
  if (/^(19|20)\d{2}$/.test(text)) {
    const year = Number(text);
    if (year >= 1970 && year <= 2030) return null;
  }
  return text
    .split(" ")
    .map((part) => {
      const lower = part.toLowerCase();
      if (ACRONYMS.has(lower)) return lower.toUpperCase();
      if (/[a-z]/i.test(part) && !/\d/.test(part) && part.length >= 4) {
        return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
      }
      return part.toUpperCase();
    })
    .join(" ");
}

export function threadUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  url.username = "";
  url.password = "";
  url.hash = "";
  url.hostname = url.hostname.toLowerCase().replace(/^www\./, "");
  url.pathname = url.pathname.replace(/\/page-\d+\/?$/i, "/").replace(/\/page\/\d+\/?$/i, "/");
  if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, "");
  const keep = new URLSearchParams();
  for (const [key, value] of url.searchParams) {
    if (key.toLowerCase().startsWith("utm_")) continue;
    keep.append(key, value);
  }
  const query = keep.toString();
  url.search = query ? `?${query}` : "";
  return url.toString();
}

function dollars(raw: string): number | null {
  const text = raw.trim().replace(/[$,\s]/g, "");
  if (!text || !/^\d+(\.\d+)?$/.test(text)) return null;
  const value = Math.round(Number(text));
  if (!Number.isInteger(value) || value < 20 || value > 75000) return null;
  return value;
}

function priceFromRow(row: Record<string, string>): { low: number; high: number | null } | null {
  const quoted = column(row, ["price_usd", "price", "amount", "cost"]);
  if (quoted) {
    const value = dollars(quoted);
    return value === null ? null : { low: value, high: null };
  }
  const low = dollars(column(row, ["price_low"]));
  const high = dollars(column(row, ["price_high"]));
  if (low !== null && high !== null) {
    return { low: Math.round((Math.min(low, high) + Math.max(low, high)) / 2), high: null };
  }
  if (low !== null) return { low, high: null };
  if (high !== null) return { low: high, high: null };
  return null;
}

function column(row: Record<string, string>, names: string[]): string {
  const entries = new Map(Object.entries(row).map(([key, value]) => [key.trim().toLowerCase(), (value ?? "").trim()]));
  for (const name of names) {
    const value = entries.get(name);
    if (value) return value;
  }
  return "";
}

function priceTypeOf(raw: string): PriceType {
  const key = keyOf(raw);
  if (key === "labor" || key === "labour" || key === "labor only" || key === "labour only") return "labor";
  if (key === "parts" || key === "part" || key === "parts only") return "parts";
  return "total";
}

/** Stored seed names. The app still reads total, parts, and labor. */
export function storedPriceType(type: PriceType): "whole_job" | "parts_only" | "labor_only" {
  if (type === "labor") return "labor_only";
  if (type === "parts") return "parts_only";
  return "whole_job";
}

export function readPriceType(raw: string): PriceType {
  return priceTypeOf(raw);
}

function kindOf(raw: string): PriceKind {
  const key = keyOf(raw);
  if (key === "paid" || key === "actual") return "paid";
  if (key === "quoted" || key === "quote" || key === "estimate") return "quoted";
  return "unclear";
}

function providerOf(raw: string): Provider | null {
  const key = keyOf(raw);
  if (key === "dealer") return "dealer";
  if (key === "independent" || key === "indie" || key === "shop" || key === "independent shop") return "independent";
  if (key === "diy" || key === "self" || key === "owner") return "diy";
  return null;
}

function monthOf(row: Record<string, string>): number | null {
  const dated = column(row, ["post_date", "date"]);
  const match = /^\d{4}-(\d{2})/.exec(dated);
  if (!match) return null;
  const month = Number(match[1]);
  if (month >= 1 && month <= 12) return month;
  return null;
}

function yearOf(row: Record<string, string>): number | null {
  const direct = column(row, ["post_year", "year", "job_year"]);
  const parsed = Number(direct);
  if (Number.isInteger(parsed) && parsed >= 1970 && parsed <= 2030) return parsed;
  const dated = column(row, ["post_date", "date"]);
  const match = /^(\d{4})/.exec(dated);
  if (!match) return null;
  const year = Number(match[1]);
  if (year >= 1970 && year <= 2030) return year;
  return null;
}

function regionOf(raw: string): string | null {
  const text = raw.replace(/[\u0000-\u001F]/g, " ").trim().replace(/\s+/g, " ");
  if (!text || text.length > 40) return null;
  if (text.split(" ").length > 6) return null;
  return text;
}

function sourceName(site: string, url: string): string {
  const host = (() => {
    try {
      return new URL(url).hostname;
    } catch {
      return "";
    }
  })();
  const key = `${keyOf(site)} ${host}`;
  if (key.includes("tractorbynet") || key.includes(" tbn") || key.startsWith("tbn")) return "TractorByNet";
  if (key.includes("orangetractortalks") || key.includes(" ott") || key.startsWith("ott")) return "Orange Tractor Talks";
  if (key.includes("yesterdaystractors")) return "Yesterday's Tractors";
  if (host) return host;
  return "Forum";
}

function stableId(parts: string[]): string {
  return createHash("sha256").update(parts.join("|")).digest("hex").slice(0, 16);
}

export function normalizeRow(
  row: Record<string, string>,
): { ok: true; price: PriceRecord } | { ok: false; reason: DropReason } {
  const currency = keyOf(column(row, ["currency"]));
  if (currency && currency !== "usd" && currency !== "$" && currency !== "us" && currency !== "dollar" && currency !== "dollars") {
    return { ok: false, reason: "currency" };
  }
  const brand = canonicalizeBrand(column(row, ["brand", "make"]));
  if (!brand) return { ok: false, reason: "brand" };
  const repair = canonicalizeRepair(column(row, ["repair", "job", "repair_name"]));
  if (!repair) return { ok: false, reason: "repair" };
  const url = threadUrl(column(row, ["url", "source_url", "link"]));
  if (!url) return { ok: false, reason: "url" };

  const money = priceFromRow(row);
  if (!money) return { ok: false, reason: "price" };

  const price: PriceRecord = {
    id: stableId([brand.slug, repair.slug, url, String(money.low), String(money.high ?? ""), column(row, ["price_type"])]),
    brand: brand.name,
    brandSlug: brand.slug,
    repair: repair.name,
    repairSlug: repair.slug,
    model: modelUnlessItIsThePrice(cleanModel(column(row, ["model", "tractor_model"])), money.low, money.high),
    price: money.low,
    priceHigh: money.high,
    priceType: priceTypeOf(column(row, ["price_type", "cost_type"])),
    kind: kindOf(column(row, ["quoted_or_paid", "quoted_vs_paid", "paid_or_quoted"])),
    provider: providerOf(column(row, ["provider", "shop", "shop_type"])),
    year: yearOf(row),
    month: monthOf(row),
    region: regionOf(column(row, ["state", "region", "location"])),
    sourceName: sourceName(column(row, ["source_site", "site", "source"]), url),
    sourceUrl: url,
    verified: false,
    origin: "forum",
  };
  return { ok: true, price };
}

export function dedupeKey(price: PriceRecord): string {
  return [price.brandSlug, price.repairSlug, price.sourceUrl ?? "", String(price.price), String(price.priceHigh ?? ""), price.priceType].join("|");
}
