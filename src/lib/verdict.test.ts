import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { headlinePrices, judgeQuote, tierFor } from "./stats";
import type { PriceRecord } from "./normalize";

function row(partial: Partial<PriceRecord> & Pick<PriceRecord, "price">): PriceRecord {
  return {
    id: String(partial.price) + (partial.priceType ?? ""),
    brand: "Kubota",
    brandSlug: "kubota",
    repair: "Clutch replacement",
    repairSlug: "clutch-replacement",
    model: null,
    priceHigh: null,
    priceType: "total",
    kind: "paid",
    provider: "dealer",
    year: 2024,
    region: null,
    sourceName: "Forum",
    sourceUrl: "https://example.com/t",
    verified: false,
    origin: "forum",
    ...partial,
  };
}

describe("tiers and verdicts", () => {
  it("does not call a price typical below 5", () => {
    assert.equal(tierFor(0), "none");
    assert.equal(tierFor(2), "too-few");
    assert.equal(tierFor(4), "few");
    assert.equal(tierFor(7), "early");
    assert.equal(tierFor(12), "typical");
  });

  it("keeps parts, labor, and DIY out of the whole-job number", () => {
    const rows = [row({ price: 3000 }), row({ price: 200, priceType: "parts" }), row({ price: 400, priceType: "labor" }), row({ price: 100, provider: "diy" })];
    const head = headlinePrices(rows);
    assert.deepEqual(head.rows.map((item) => item.price), [3000]);
  });

  it("refuses a high or low verdict under 5 prices", () => {
    assert.equal(judgeQuote(9000, [1000, 2000, 3000]).verdict, "unknown");
  });

  it("ranks a quote among 12 prices", () => {
    const values = [1000, 1500, 1800, 2000, 2200, 2500, 2800, 3000, 3200, 3600, 4000, 5000];
    const judged = judgeQuote(3200, values);
    assert.equal(judged.total, 12);
    assert.ok(judged.verdict === "usual" || judged.verdict === "high");
    assert.equal(judged.higherThan, values.filter((value) => value < 3200).length);
  });
});
