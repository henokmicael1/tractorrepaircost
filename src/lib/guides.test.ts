import assert from "node:assert/strict";
import { test } from "node:test";
import { guides } from "../../content/guides";
import { brandSentence, guideFacts, hourlySentence, partsSentence } from "./guides";
import type { PriceRecord } from "./normalize";
import { importedPrices } from "./catalog";

function row(price: number, extra: Partial<PriceRecord> = {}): PriceRecord {
  return { id: String(price) + (extra.brand ?? ""), brand: "Kubota", brandSlug: "kubota", repair: "Clutch replacement", repairSlug: "clutch-replacement", model: null, price, priceHigh: null, priceType: "total", kind: "paid", provider: null, year: 2024, month: null, region: null, sourceName: "TractorByNet", sourceUrl: "https://example.com/" + price, verified: false, origin: "forum", ...extra } as PriceRecord;
}

test("examples are real rows with their own source links", () => {
  const facts = guideFacts([row(1000), row(2000), row(3000), row(4000, { priceType: "parts" })]);
  assert.deepEqual(facts.examples.map((item) => item.amount), [1000, 2000, 3000]);
  assert.equal(facts.examples[0]?.sourceUrl, "https://example.com/1000");
  assert.equal(facts.parts, null);
});

test("brand sentence needs three prices per brand", () => {
  const rows = [row(1000), row(2000), row(3000), row(9000, { brand: "Kioti", brandSlug: "kioti" })];
  const facts = guideFacts(rows);
  assert.equal(facts.brands.length, 1);
  assert.match(brandSentence(facts, "x"), /Kubota has the most prices for x \(3, median \$2,000\)/);
  assert.equal(partsSentence(facts), "");
  assert.ok(hourlySentence(facts).length === 0 || /median of \$/.test(hourlySentence(facts)));
});

test("every guide has enough real data behind it and no digits of its own", () => {
  const all = importedPrices();
  for (const guide of guides) {
    const rows = all.filter((item) => item.repairSlug === guide.slug);
    assert.ok(guideFacts(rows).examples.length >= 3, guide.slug);
    const text = [...guide.what, ...guide.signs, ...guide.priceExtra, ...guide.diy, ...guide.faq.flatMap((item) => [item.question, item.answer])].join(" ");
    assert.ok(!/\d/.test(text), guide.slug + " has a hand-typed number: " + (text.match(/.{20}\d.{20}/)?.[0] ?? ""));
  }
});
