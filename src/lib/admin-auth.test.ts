import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { openSessionId, sealSessionId } from "./admin-auth";

describe("admin session signature", () => {
  it("opens a session signed with its own key and rejects another key", () => {
    const id = "ab".repeat(32);
    const sealed = sealSessionId(id, "signing-key");
    assert.equal(openSessionId(sealed, "signing-key"), id);
    assert.equal(openSessionId(sealed, "other-key"), null);
    assert.equal(openSessionId(id, "signing-key"), null);
  });
});
