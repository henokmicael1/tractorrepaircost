import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { skipEvent, verifiedBotFromCf } from "./event-guard";

describe("skipEvent", () => {
  it("drops bots, headless runs, and the test header", () => {
    assert.equal(skipEvent({ userAgent: "Mozilla/5.0 (compatible; Googlebot/2.1)", testHeader: null, verifiedBot: false }), true);
    assert.equal(skipEvent({ userAgent: "curl/8.0", testHeader: null, verifiedBot: false }), true);
    assert.equal(skipEvent({ userAgent: "python-requests/2.31", testHeader: null, verifiedBot: false }), true);
    assert.equal(skipEvent({ userAgent: "Mozilla/5.0 HeadlessChrome", testHeader: null, verifiedBot: false }), true);
    assert.equal(skipEvent({ userAgent: "Mozilla/5.0 Chrome", testHeader: "1", verifiedBot: false }), true);
    assert.equal(skipEvent({ userAgent: "Mozilla/5.0 Chrome", testHeader: null, verifiedBot: true }), true);
    assert.equal(skipEvent({ userAgent: "Mozilla/5.0 Chrome", testHeader: null, verifiedBot: false, prefetch: true }), true);
    assert.equal(skipEvent({ userAgent: "Mozilla/5.0 Chrome-Lighthouse", testHeader: null, verifiedBot: false }), true);
    assert.equal(skipEvent({ userAgent: "Mozilla/5.0 Chrome", testHeader: null, verifiedBot: false, prefetch: false }), false);
  });

  it("keeps a normal browser and a Cubot phone", () => {
    assert.equal(skipEvent({ userAgent: "Mozilla/5.0 (Linux; Android 12; Cubot Note 20) Chrome/120.0", testHeader: null, verifiedBot: false }), false);
    assert.equal(skipEvent({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15", testHeader: null, verifiedBot: false }), false);
  });

  it("reads Cloudflare verified-bot flags when they are present", () => {
    assert.equal(verifiedBotFromCf({ botManagement: { verifiedBot: true } }), true);
    assert.equal(verifiedBotFromCf({ verifiedBotCategory: "Search Engine" }), true);
    assert.equal(verifiedBotFromCf({ botManagement: { verifiedBot: false } }), false);
    assert.equal(verifiedBotFromCf(undefined), false);
  });
});
