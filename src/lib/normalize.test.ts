import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cleanModel, dedupeKey, normalizeRow, threadUrl } from "./normalize";

describe("normalizeRow", () => {
  it("keeps a usable forum price and drops the post text", () => {
    const result = normalizeRow({
      repair: "clutch",
      brand: "Kubota",
      model: "l3901",
      price_usd: "$3,600",
      quoted_vs_paid: "paid",
      provider: "dealer",
      post_year: "2024",
      state: "California",
      source_site: "tractorbynet.com",
      url: "https://www.tractorbynet.com/forums/threads/example.1/page-2",
      quote_snippet: "This whole post must never be stored.",
    });
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.price.brand, "Kubota");
    assert.equal(result.price.repair, "Clutch replacement");
    assert.equal(result.price.repairSlug, "clutch-replacement");
    assert.equal(result.price.model, "L3901");
    assert.equal(result.price.price, 3600);
    assert.equal(result.price.kind, "paid");
    assert.equal(result.price.provider, "dealer");
    assert.equal(result.price.sourceName, "TractorByNet");
    assert.equal(result.price.sourceUrl, "https://tractorbynet.com/forums/threads/example.1");
    assert.equal("quote_snippet" in result.price, false);
    assert.equal(JSON.stringify(result.price).includes("whole post"), false);
  });

  it("keeps an unknown brand and drops a junk repair, a bad price, and a bad url", () => {
    const unknown = normalizeRow({ brand: "unknown", repair: "clutch", price_usd: "100", url: "https://example.com/a" });
    assert.equal(unknown.ok, true);
    if (unknown.ok) assert.equal(unknown.price.brandSlug, "unknown");
    assert.equal(
      normalizeRow({ brand: "Kubota", repair: "other_repair", price_usd: "100", url: "https://example.com/a" }).ok,
      false,
    );
    assert.equal(normalizeRow({ brand: "Kubota", repair: "clutch", price_usd: "0", url: "https://example.com/a" }).ok, false);
    assert.equal(normalizeRow({ brand: "Kubota", repair: "clutch", price_usd: "100", url: "javascript:alert(1)" }).ok, false);
  });

  it("reads the second file's column names and a price range", () => {
    const result = normalizeRow({
      repair: "hst_hydrostatic",
      brand: "jd",
      model: "2020",
      price_low: "15000",
      price_high: "20000",
      price_type: "total",
      quoted_vs_paid: "quoted",
      provider: "DIY",
      post_date: "2024-05-01",
      currency: "USD",
      source_site: "ott",
      url: "https://www.orangetractortalks.com/forums/threads/example.2/",
      snippet: "Do not keep this sentence.",
      thread_title: "Do not keep the title",
    });
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.price.brand, "John Deere");
    assert.equal(result.price.repairSlug, "hydrostatic-transmission");
    assert.equal(result.price.model, null);
    assert.equal(result.price.price, 17500);
    assert.equal(result.price.priceHigh, null);
    assert.equal(result.price.provider, "diy");
    assert.equal(result.price.year, 2024);
    assert.equal(result.price.sourceName, "Orange Tractor Talks");
    assert.equal(JSON.stringify(result.price).includes("Do not keep"), false);
  });

  it("collapses the same price posted on page 2 of a thread", () => {
    const first = normalizeRow({
      brand: "Kubota",
      repair: "clutch",
      price_usd: "2200",
      url: "https://tractorbynet.com/forums/threads/job.9/",
    });
    const second = normalizeRow({
      brand: "Kubota",
      repair: "clutch",
      price_usd: "2200",
      url: "https://www.tractorbynet.com/forums/threads/job.9/page-2",
    });
    assert.equal(first.ok && second.ok, true);
    if (!first.ok || !second.ok) return;
    assert.equal(dedupeKey(first.price), dedupeKey(second.price));
  });
});

describe("cleanModel", () => {
  it("uppercases model codes and keeps words", () => {
    assert.equal(cleanModel("l2350dt"), "L2350DT");
    assert.equal(cleanModel("Boomer 37"), "Boomer 37");
    assert.equal(cleanModel("2009"), null);
  });

  it("drops a model that is just the price repeated", () => {
    const result = normalizeRow({
      brand: "Kubota",
      repair: "clutch",
      model: "4080",
      price_usd: "4080",
      url: "https://example.com/thread",
    });
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.price.model, null);
    assert.equal(result.price.price, 4080);
  });

  it("uses the middle price when price_usd is blank", () => {
    const result = normalizeRow({
      brand: "Kubota",
      repair: "hydraulic_cylinder_reseal",
      price_usd: "",
      price_low: "195",
      price_high: "230",
      price_type: "total",
      url: "https://example.com/mid",
    });
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.price.price, 213);
    assert.equal(result.price.priceHigh, null);
  });
});

describe("threadUrl", () => {
  it("refuses non-http links", () => {
    assert.equal(threadUrl("data:text/html,hi"), null);
    assert.equal(threadUrl("not a url"), null);
  });
});
