# v6.2 prod result

## v6.2 — sitemap 404 fix + build-id cache key (2026-12-13, live)

**Root cause of the 10 sitemap 404s:** `src/app/[brand]/model/[model]/page.tsx` validated the *brand* slug with the *model* slug regex (`^[a-z0-9]{1,40}$`, no hyphens), so every hyphenated brand (john-deere, new-holland, case-ih…) hit `notFound()` even though the sitemap legitimately listed it. Fix: `src/lib/slugs.ts` has separate brand/model patterns, `modelPageRows()` (used by the page) and `sitemapModelKeys()` (used by the sitemap, same data source `getAllPrices()`, skips unknown brands/invalid slugs and models with <3 prices). Sitemap can no longer list a URL the page rejects. Models with <3 prices stay noindex and are not in the sitemap.

**Tests:** `src/lib/slugs.test.ts` (35 unit tests total pass); `tests/e2e.mjs` requests every sitemap URL + its CSS and expects 200 ("sitemap urls all 200 (61)").

**Also included:** bd6d6ae (build id in HTML cache key, `/__trc_build/<id>/path`) — after this deploy no stale-CSS window (first prod requests were all MISS, CSS 200).

**Staging** (tractorrepaircost-staging, version 4e2e7472-b498-4e58-90ec-02d740b0096f): e2e 66/66, 300-req load all 200 (0 1102), sitemap sweep 61/61 + CSS 200.

**Prod:** version **8a5f6ba7-3bcc-40fc-93e7-91f002f30ecc**. Rollback target: 269edee9-edf7-466c-94b6-d0cf28f037c9 (`npx wrangler rollback 269edee9-edf7-466c-94b6-d0cf28f037c9`). D1 backup: /workspace/trc-backups/d1-pre-v62-20261213-234219.sql; Time Travel bookmark 0000001d-00000028-00005141-81066361b49f38aca4bbe288684b7b2f.
Prod checks: smoke 17 URLs all 200; sitemap sweep 61/61 = 200 (19 model pages incl. john-deere/1025r, new-holland/1920), CSS cEdzRO0a.css 200 on all; 150-req load all 200 (0 1102; p50 26 ms, p95 113 ms); www→apex 301; /admin login 200; beacon present once; "351 prices" present. GraphQL: 208 requests, 0 errors, cpu p50 ~10.6 ms / p99 ~123 ms (same profile as v6; no 1102). Test rows cleaned (submissions/rate_events/admin_sessions = 0, seed_prices 351).
