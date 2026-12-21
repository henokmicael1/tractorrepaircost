import assert from "node:assert/strict";
import { test } from "node:test";
import { isStagingHost } from "./event-guard";
import type { PriceRecord } from "./normalize";
import { costDescription, costFaqs, costIntro, costTitle, costTitleBrand, jsonLd, repairLabel, repairPhrase, seoStats } from "./seo";

function row(price: number, extra: Partial<PriceRecord> = {}): PriceRecord {
  return { id: String(price), brand: "Kubota", brandSlug: "kubota", repair: "Clutch replacement", repairSlug: "clutch-replacement", model: null, price, priceHigh: null, priceType: "total", kind: "paid", provider: null, year: 2024, month: null, region: null, sourceName: "x", sourceUrl: null, verified: false, origin: "forum", ...extra } as PriceRecord;
}

const rows = [row(1800), row(3000, { kind: "quoted", year: 2021 }), row(3500, { provider: "dealer", model: "L3901" }), row(4000, { provider: "dealer", model: "L3901" }), row(4400, { provider: "independent" }), row(4400, { provider: "independent" }), row(150, { priceType: "parts" })];

test("stats use whole-job rows only", () => {
  const stats = seoStats(rows);
  assert.equal(stats.count, 6);
  assert.equal(stats.low, 1800);
  assert.equal(stats.high, 4400);
  assert.equal(stats.paid, 5);
  assert.equal(stats.quoted, 1);
  assert.equal(stats.yearMin, 2021);
  assert.equal(stats.yearMax, 2024);
});

test("title is keyword-led and uses real numbers", () => {
  const title = costTitle("Kubota Clutch Replacement", seoStats(rows));
  assert.equal(title, "Kubota Clutch Replacement Cost: $1,800–$4,400 (6 prices)");
  assert.ok(title.length <= 64);
  const long = costTitle("Kubota Transmission and Rear End Repair", seoStats(rows));
  assert.ok(long.length <= 64, long);
  assert.match(long, /\$1,800–\$4,400/);
  assert.equal(costTitleBrand("Bobcat", 4), "Bobcat Tractor Repair Costs: 4 Real Prices | TractorRepairCost");
  assert.equal(costTitleBrand("Massey Ferguson", 8), "Massey Ferguson Tractor Repair Costs: 8 Real Prices");
});

test("description stays within 160 characters and carries the count", () => {
  const text = costDescription("Kubota clutch replacement", seoStats(rows));
  assert.ok(text.length <= 160, text);
  assert.match(text, /^6 real prices for Kubota clutch replacement: \$1,800 to \$4,400/);
});

test("intro and faqs come from the data", () => {
  const stats = seoStats(rows);
  assert.match(costIntro("Kubota clutch replacement", stats), /6 whole-job prices .* \$1,800 to \$4,400/);
  const faqs = costFaqs("Kubota clutch replacement", stats);
  assert.ok(faqs.length >= 2);
  assert.match(faqs[0]?.answer ?? "", /6 reported prices/);
  assert.deepEqual(costFaqs("x", seoStats([row(1), row(2)])), []);
});

test("labels read like search phrases", () => {
  assert.equal(repairLabel("hydrostatic-transmission"), "Hydrostatic Transmission Repair");
  assert.equal(repairPhrase("dpf-def-egr-emissions"), "DPF, DEF and EGR emissions repair");
  assert.equal(repairLabel("some-new-thing", "some new thing (x)"), "Some New Thing");
});

test("json-ld cannot close the script tag", () => {
  assert.ok(!jsonLd({ a: "</script><b>" }).includes("</script>"));
  assert.deepEqual(JSON.parse(jsonLd({ a: "x<y" })), { a: "x<y" });
});

test("only workers.dev hosts are staging, so noindex never reaches production", () => {
  assert.equal(isStagingHost("tractorrepaircost-staging.henokmicael1.workers.dev"), true);
  assert.equal(isStagingHost("tractorrepaircost.com"), false);
  assert.equal(isStagingHost("www.tractorrepaircost.com"), false);
  assert.equal(isStagingHost("tractorrepaircost.com:443"), false);
});

test("intro uses singular wording when there is one price", () => {
  const paid = costIntro("LS hydraulic pump repair", seoStats([row(2000, { year: 2025 })]));
  assert.match(paid, /It was a paid price\./);
  assert.doesNotMatch(paid, /All 1/);
  const quoted = costIntro("Case IH hydraulic pump repair", seoStats([row(1500, { kind: "quoted", year: 2025 })]));
  assert.match(quoted, /It was a quote\./);
  assert.doesNotMatch(quoted, /All 1/);
  assert.match(costIntro("Kubota clutch replacement", seoStats(rows.filter((r) => r.kind === "paid"))), /All 5 were paid prices\./);
});
