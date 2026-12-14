import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { csvCell } from "./submissions";

describe("csvCell", () => {
  it("prefixes a formula and still quotes commas", () => {
    assert.equal(csvCell("=1+1"), "'=1+1");
    assert.equal(csvCell("+1"), "'+1");
    assert.equal(csvCell("-1"), "'-1");
    assert.equal(csvCell("@sum"), "'@sum");
    assert.equal(csvCell("\tcmd"), "'\tcmd");
    assert.equal(csvCell("\r=1"), "\"'\r=1\"");
    assert.equal(csvCell("=1,2"), "\"'=1,2\"");
  });

  it("leaves ordinary text unchanged", () => {
    assert.equal(csvCell("Kubota"), "Kubota");
    assert.equal(csvCell(2400), "2400");
    assert.equal(csvCell("say \"hi\""), "\"say \"\"hi\"\"\"");
  });
});
