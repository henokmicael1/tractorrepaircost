import assert from "node:assert/strict";
import { test } from "node:test";
import { allowCount, isCountEvent, isCountSource, shouldSkipCount } from "./counts";

test("only known events and sources are accepted", () => {
  assert.equal(isCountEvent("page_view"), true);
  assert.equal(isCountEvent("drop table"), false);
  assert.equal(isCountSource("ads"), true);
  assert.equal(isCountSource("google"), false);
});

test("bots and test runs are not counted", () => {
  const h = (map: Record<string, string>) => ({ get: (n: string) => map[n] ?? null });
  assert.equal(shouldSkipCount(h({ "user-agent": "Mozilla/5.0 Chrome/130" })), false);
  assert.equal(shouldSkipCount(h({ "user-agent": "Googlebot/2.1" })), true);
  assert.equal(shouldSkipCount(h({ "user-agent": "curl/8" })), true);
  assert.equal(shouldSkipCount(h({ "user-agent": "Mozilla/5.0", "x-trc-test": "1" })), true);
});

test("per-minute cap", () => {
  const now = 5_000_000_000_000;
  let ok = 0;
  for (let i = 0; i < 5; i++) if (allowCount(now, 3)) ok++;
  assert.equal(ok, 3);
  assert.equal(allowCount(now + 61_000, 3), true);
});
