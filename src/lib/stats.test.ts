import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { PriceRecord } from "./normalize";
import { chartAxis, chartScale, headlinePrices, median, quoteBand, shareBelow, statPrice, summarize, verdictTitle } from "./stats";

function price(partial: Partial<PriceRecord> & Pick<PriceRecord, "price">): PriceRecord {
  return {
    id: String(partial.price),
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

describe("stats", () => {
  it("uses the middle price and the midpoint of a range", () => {
    assert.equal(median([100, 300, 200]), 200);
    assert.equal(median([100, 200]), 150);
    const ranged = price({ price: 2000, priceHigh: 3000 });
    assert.equal(statPrice(ranged), 2500);
  });

  it("keeps parts and labor out of the typical price", () => {
    const rows = [
      price({ price: 3000 }),
      price({ price: 200, priceType: "parts" }),
    ];
    const head = headlinePrices(rows);
    assert.equal(head.partialsSeparate, true);
    assert.equal(summarize(head.rows).median, 3000);
    assert.equal(head.rows.length, 1);
  });

  it("calls a quote low, typical, or high in plain bands", () => {
    const values = [1000, 2000, 3000, 4000, 5000];
    assert.equal(quoteBand(shareBelow(1000, values)), "low");
    assert.equal(quoteBand(shareBelow(3000, values)), "typical");
    assert.equal(quoteBand(shareBelow(5000, values)), "high");
    assert.ok(shareBelow(5000, values) >= 0.8);
  });

  it("keeps one high price from squashing the rest of the bar", () => {
    const scale = chartScale([100, 100, 121, 130, 150, 213, 220, 240, 300, 459, 600, 2000]);
    assert.equal(scale.axisLow, 100);
    assert.equal(scale.axisHigh, 600);
    assert.deepEqual(scale.pinned, [2000]);
  });

  it("uses twice the upper quartile when that is the tighter cap", () => {
    const values = [10, 10, 10, 10, 10, 10, 10, 10, 12, 5000];
    const scale = chartScale(values);
    assert.ok(scale.axisHigh < 5000);
    assert.equal(scale.pinned.at(-1), 5000);
  });

  it("stretches the axis to include a quote above every price", () => {
    const scale = chartAxis([1381, 2500, 3600, 6718], 7889);
    assert.ok(scale.axisHigh >= 7889);
    assert.ok(scale.axisLow <= 1381);
  });

  it("names a quote that beats every price", () => {
    assert.equal(verdictTitle(9, 9, 7889, 1381), "Higher than every price we have");
    assert.equal(verdictTitle(9, 10, 7000, 1000), "Higher than most");
    assert.equal(verdictTitle(0, 9, 400, 1381), "Lower than every price we have");
  });
});
