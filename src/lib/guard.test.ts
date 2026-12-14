import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { clientKey, trustedProxyAddress } from "./guard";
import { consumeRate } from "./rate-limit";

function headers(values: Record<string, string>): { get(name: string): string | null } {
  return { get: (name) => values[name.toLowerCase()] ?? null };
}

describe("trusted proxy address", () => {
  it("uses only the address the proxy appended", () => {
    const spoofed = headers({ "x-forwarded-for": "1.1.1.1, 203.0.113.8" });
    const direct = headers({ "x-forwarded-for": "203.0.113.8" });
    assert.equal(trustedProxyAddress(spoofed), "203.0.113.8");
    assert.equal(clientKey(spoofed), clientKey(direct));
    assert.notEqual(clientKey(spoofed), clientKey(headers({ "x-forwarded-for": "198.51.100.10" })));
  });

  it("ignores a visitor-supplied address when the proxy did not append one", () => {
    const realOnly = headers({ "x-real-ip": "203.0.113.8", "x-forwarded-for": "1.2.3.4, not-an-ip" });
    const missing = headers({});
    assert.equal(trustedProxyAddress(realOnly), null);
    assert.equal(trustedProxyAddress(missing), null);
    assert.equal(clientKey(realOnly), clientKey(missing));
    assert.equal(clientKey(headers({ "x-real-ip": "8.8.8.8" })), clientKey(missing));
  });
});

describe("shared rate limit", () => {
  it("stops at the limit and keeps a separate key", async () => {
    const db = new PGlite();
    const migration = await readFile("migrations/005_rate_limits.sql", "utf8");
    await db.exec(migration);
    const previous = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;
    const globalDb = globalThis as unknown as { dbLocal?: Promise<PGlite> };
    const saved = globalDb.dbLocal;
    globalDb.dbLocal = Promise.resolve(db);
    try {
      const key = "a".repeat(64);
      const other = "b".repeat(64);
      const results = [];
      for (let i = 0; i < 4; i += 1) results.push(await consumeRate("submission", key, 3, 60_000));
      assert.deepEqual(results, [true, true, true, false]);
      assert.equal(await consumeRate("submission", other, 3, 60_000), true);
      await db.query("update rate_events set created_at = now() - interval '2 minutes' where key_hash = $1", [key]);
      assert.equal(await consumeRate("submission", key, 3, 60_000), true);
    } finally {
      globalDb.dbLocal = saved;
      if (previous === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = previous;
      await db.close();
    }
  });
});
