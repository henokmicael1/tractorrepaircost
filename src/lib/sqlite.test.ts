import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { toSqlite } from "./sqlite";

describe("toSqlite", () => {
  it("keeps placeholder order and rewrites clocks", () => {
    const query = toSqlite(
      "select count(*)::int as n from submissions where has_invoice and created_at > now() - interval '1 day'",
    );
    assert.equal(query, "select count(*) as n from submissions where has_invoice and created_at > datetime('now', '-1 day')");
  });

  it("rewrites a millisecond window without moving its placeholder", () => {
    const query = toSqlite(
      "select count(*)::int as n from rate_events where bucket = $1 and key_hash = $2 and created_at > now() - ($3::int * interval '1 millisecond')",
    );
    assert.equal(
      query,
      "select count(*) as n from rate_events where bucket = ? and key_hash = ? and created_at > datetime('now', printf('-%d seconds', ? / 1000))",
    );
  });
});
