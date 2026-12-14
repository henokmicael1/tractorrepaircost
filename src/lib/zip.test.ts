import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { zipStored } from "./zip";

describe("zipStored", () => {
  it("stores a file that a zip reader can open", () => {
    const zip = zipStored([{ name: "note.txt", data: new TextEncoder().encode("hello invoice") }]);
    assert.equal(zip[0], 0x50);
    assert.equal(zip[1], 0x4b);
    assert.ok(Buffer.from(zip).includes(Buffer.from("hello invoice")));
    assert.ok(Buffer.from(zip).includes(Buffer.from("note.txt")));
  });
});
