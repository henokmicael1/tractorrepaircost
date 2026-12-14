import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ageFrom, judge, parseAmount, type RepairStat } from "./replace";

const stat: RepairStat = { slug: "clutch-replacement", label: "Clutch replacement", count: 20, low: 900, high: 9000, typical: 3500, p25: 2500, p75: 4500 };

describe("repair or replace", () => {
  it("parses amounts", () => {
    assert.equal(parseAmount("$4,500"), 4500);
    assert.equal(parseAmount("4.5k"), 4500);
    assert.equal(parseAmount("abc"), null);
    assert.equal(parseAmount("0"), null);
  });
  it("turns a year into an age", () => {
    assert.equal(ageFrom(2006, 2026), 20);
    assert.equal(ageFrom(15, 2026), 15);
    assert.equal(ageFrom(3000, 2026), null);
  });
  it("uses the quarter and half rules of thumb", () => {
    assert.equal(judge({ value: 20000, quote: 3000, nowYear: 2026 }).verdict, "repair");
    assert.equal(judge({ value: 10000, quote: 3000, nowYear: 2026 }).verdict, "close");
    assert.equal(judge({ value: 6000, quote: 4000, nowYear: 2026 }).verdict, "price-replace");
    assert.equal(judge({ value: 3000, quote: 4000, nowYear: 2026 }).verdict, "over");
  });
  it("compares the quote with our prices", () => {
    assert.equal(judge({ value: 20000, quote: 9500, stat, nowYear: 2026 }).quoteVsData, "high");
    assert.equal(judge({ value: 20000, quote: 5000, stat, nowYear: 2026 }).quoteVsData, "above");
    assert.equal(judge({ value: 20000, quote: 3000, stat, nowYear: 2026 }).quoteVsData, "usual");
    assert.equal(judge({ value: 20000, quote: 500, stat, nowYear: 2026 }).quoteVsData, "low");
  });
  it("describes age and hours in plain words", () => {
    const text = judge({ value: 20000, quote: 3000, yearOrAge: 2006, hours: 2100, nowYear: 2026 }).reasons.join(" ");
    assert.ok(text.includes("is about 20 years old with 2,100 hours"));
    assert.ok(judge({ value: 20000, quote: 3000, hours: 900, nowYear: 2026 }).reasons.join(" ").includes("has 900 hours"));
  });
  it("shows a rounded share, not fake precision", () => {
    assert.equal(judge({ value: 30000, quote: 10000, nowYear: 2026 }).shareText, "about 33%");
  });
});
