import assert from "node:assert/strict";
import { describe, it } from "node:test";
import prices from "../data/prices.json";
import { brandSlugPattern, hasModelPage, modelHref, modelPageKeys, modelPageRows, modelSlugPattern, MODEL_MIN_WHOLE_JOB, sitemapModelKeys } from "./slugs";

type Row = { brandSlug: string; model: string | null; priceType: string; provider: string | null };
const rows = (prices as unknown as { prices: Row[] }).prices;
const whole = (list: Row[]) => list.filter((row) => row.priceType === "total" && row.provider !== "diy").length;

describe("model page slugs", () => {
  it("accepts hyphenated brand slugs (john-deere, new-holland, massey-ferguson)", () => {
    for (const brand of ["john-deere", "new-holland", "massey-ferguson", "kubota"]) assert.equal(brandSlugPattern.test(brand), true, brand);
    assert.equal(modelSlugPattern.test("1025r"), true);
    assert.equal(modelSlugPattern.test("1025-r"), false);
  });

  it("serves the model pages that have enough whole-job prices", () => {
    assert.ok(hasModelPage(rows, "john-deere", "1025r"));
    assert.ok(hasModelPage(rows, "new-holland", "1920"));
    assert.equal(modelPageRows(rows, "unknown", "1025r").length, 0);
  });

  it("gives no page to thin models (fewer than 3 whole-job prices)", () => {
    assert.equal(hasModelPage(rows, "john-deere", "2305"), false);
    assert.equal(modelHref("john-deere", "2305", modelPageKeys(rows)), null);
    assert.equal(modelHref("john-deere", "1025R", modelPageKeys(rows)), "/john-deere/model/1025r");
  });

  it("lists in the sitemap only model pages with 3 or more whole-job prices", () => {
    const keys = sitemapModelKeys(rows);
    assert.ok(keys.length >= 10);
    assert.ok(keys.includes("john-deere/model/1025r"));
    for (const key of keys) {
      const [brand, , model] = key.split("/");
      assert.ok(whole(modelPageRows(rows, brand, model)) >= MODEL_MIN_WHOLE_JOB, key);
    }
  });
});
