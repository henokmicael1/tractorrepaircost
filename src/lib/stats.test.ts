import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { PriceRecord } from "./normalize";
import { headlinePrices, median, quoteBand, shareBelow, statPrice, summarize } from "./stats";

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

  it("keeps parts and labor out of the typical price when enough totals exist", () => {
    const rows = [
      price({ price: 3000 }),
      price({ price: 3600 }),
      price({ price: 4200 }),
      price({ price: 200, priceType: "parts" }),
    ];
    const head = headlinePrices(rows);
    assert.equal(head.partialsSeparate, true);
    assert.equal(summarize(head.rows).median, 3600);
    assert.equal(summarize(head.rows).low, 3000);
  });

  it("calls a quote low, typical, or high in plain bands", () => {
    const values = [1000, 2000, 3000, 4000, 5000];
    assert.equal(quoteBand(shareBelow(1000, values)), "low");
    assert.equal(quoteBand(shareBelow(3000, values)), "typical");
    assert.equal(quoteBand(shareBelow(5000, values)), "high");
    assert.ok(shareBelow(5000, values) >= 0.8);
  });
});
