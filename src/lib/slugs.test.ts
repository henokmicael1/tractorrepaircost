import assert from "node:assert/strict";
import { describe, it } from "node:test";
import prices from "../data/prices.json";
import { brandSlugPattern, modelPageRows, modelSlugPattern, sitemapModelKeys } from "./slugs";

type Row = { brandSlug: string; model: string | null };
const rows = (prices as unknown as { prices: Row[] }).prices;

describe("model page slugs", () => {
  it("accepts hyphenated brand slugs (john-deere, new-holland, massey-ferguson)", () => {
    for (const brand of ["john-deere", "new-holland", "massey-ferguson", "kubota"]) assert.equal(brandSlugPattern.test(brand), true, brand);
    assert.equal(modelSlugPattern.test("1025r"), true);
    assert.equal(modelSlugPattern.test("1025-r"), false);
  });

  it("serves the model pages that used to 404", () => {
    assert.ok(modelPageRows(rows, "john-deere", "1025r").length >= 3);
    assert.ok(modelPageRows(rows, "new-holland", "1920").length >= 3);
    assert.equal(modelPageRows(rows, "unknown", "1025r").length, 0);
  });

  it("lists in the sitemap only model pages that exist and have 3 or more prices", () => {
    const keys = sitemapModelKeys(rows);
    assert.ok(keys.length > 10);
    assert.ok(keys.includes("john-deere/model/1025r"));
    for (const key of keys) {
      const [brand, , model] = key.split("/");
      assert.ok(modelPageRows(rows, brand, model).length >= 3, key);
    }
  });
});
