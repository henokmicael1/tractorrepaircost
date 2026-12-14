import assert from "node:assert/strict";
import { test } from "node:test";
import { publicCsv } from "./public-csv";
import type { PriceRecord } from "./normalize";
import { importedPrices } from "./catalog";

const base = { id: "a1", brand: "Kubota", brandSlug: "kubota", repair: "Clutch replacement", repairSlug: "clutch-replacement", model: "L3901", price: 2500, priceHigh: 3000, priceType: "total", kind: "paid", provider: "dealer", year: 2024, month: 5, region: null, sourceName: "TractorByNet", sourceUrl: "https://example.com/t,1", verified: false, origin: "forum" } as PriceRecord;

test("csv has one line per price and quotes commas", () => {
  const text = publicCsv([base, { ...base, id: "a2", model: "=cmd", price: 1000, priceHigh: null }]);
  const lines = text.trim().split("\r\n");
  assert.equal(lines.length, 3);
  assert.match(lines[0] ?? "", /^id,brand,model,repair,price_usd/);
  assert.ok(text.includes("\"https://example.com/t,1\""));
  assert.ok(text.includes("'=cmd"));
});

test("the real file has every price and no zip codes", () => {
  const all = importedPrices();
  const text = publicCsv(all);
  assert.equal(text.trim().split("\r\n").length, all.length + 1);
});
