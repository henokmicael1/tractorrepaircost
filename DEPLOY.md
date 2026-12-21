# Deploying TractorRepairCost to Cloudflare

Live: https://tractorrepaircost.com (www 301-redirects to the apex). Worker: `tractor-repair-cost`, account e7579b6e7e056390c77212cae0da9e29. workers.dev is disabled on purpose (no duplicate site).

## Steps
1. `npm ci`
2. `export CLOUDFLARE_ACCOUNT_ID=e7579b6e7e056390c77212cae0da9e29` (and CLOUDFLARE_API_TOKEN)
3. Database (D1 `tractor-repair-cost`, id 3286ead3-31d9-4da1-8d03-fbbf59447a15): `npx wrangler d1 migrations apply tractor-repair-cost --remote`. The Worker does not create tables itself; migrations in migrations/d1 own the schema.
4. Deploy: `npm run deploy:vinext` (or `npx cf deploy`). Domains come from `domains` in cloudflare.config.ts.
5. Secrets: TRACTOR_REPAIR_ADMIN_TOKEN is set as a Worker secret. Local copy: /home/box/secrets/tractorrepaircost-admin-token (mode 600). First deploy of a brand-new Worker needs `npx cf deploy --secrets-file <file with TRACTOR_REPAIR_ADMIN_TOKEN=...>`; later deploys keep the secret.
6. Test: `BASE_URL=https://tractorrepaircost.com TRACTOR_REPAIR_ADMIN_TOKEN=... node tests/e2e.mjs`, then clean test rows: `delete from submissions; delete from rate_events; delete from admin_sessions; delete from events;` (only safe before real data exists; otherwise delete by created_at window).

## Notes
- Fixed: a module-level cached schema promise made ~7% of requests return 500 ("promise created by a request that has since ended"). Never cache promises across requests in a Worker.
- Web Analytics (CF_BEACON_TOKEN) is not set: the API token lacks Account Analytics/RUM permission. Create a site in the dashboard (Web Analytics) and run `npx wrangler secret put CF_BEACON_TOKEN`; the layout picks it up automatically.
- Zone settings changed via API: Always Use HTTPS on, SSL mode full.


## v4 redesign (2026-12-13)
- v4 comes from cloud-agent bundle commit 542aa72, merged into the deploy branch as a merge commit on top of 12d4d22 (branch `deploy-v4`).
- Deploy-only changes kept: `domains` in cloudflare.config.ts, no CF_BEACON_TOKEN declaration (Web Analytics is auto-injected by Cloudflare; declaring/setting it would double-count), and the db.ts fix that never caches a schema promise across requests.
- `migrations/d1/0003_seed_prices.sql` creates `seed_prices` and deletes+reinserts only that table (351 audited prices). Owner submissions and events are untouched. Safe to re-run with `npx wrangler d1 execute tractor-repair-cost --remote --file=migrations/d1/0003_seed_prices.sql`.
- Before deploying: record `npx wrangler deployments status`, the D1 time-travel bookmark (`npx wrangler d1 time-travel info tractor-repair-cost`) and an export (`npx wrangler d1 export tractor-repair-cost --remote --output /workspace/trc-backups/...sql`). See deploy-logs/.
- Rollback: `npx wrangler rollback <version-id>`; D1: `npx wrangler d1 time-travel restore tractor-repair-cost --bookmark=<bookmark>`.
- Events from tests carry `x-trc-test: 1` and bots are skipped, so they are not counted; e2e submissions still need cleanup by created_at window.

## v4 attempt, 2026-12-13: rolled back
v4 (merge 9ce7eb5, Worker version 7489dd1b-af98-4cd4-b578-b006be8be9ed) passed e2e 65/65, then started returning 500s ("promise was created by a request that has since ended") and 503s (error 1102, CPU limit). Production was rolled back to bce4625b-e48b-422c-a66b-73a3bd0055e0 (12d4d22). D1 migration 0003 stays applied (seed_prices = 351; unused by 12d4d22). Details: deploy-logs/v4-deploy-result.md.

## Staging worker (kept for future releases)
- Separate Worker `tractorrepaircost-staging` at https://tractorrepaircost-staging.henokmicael1.workers.dev, same D1 (shared with production, so clean test rows after e2e), noindex header, no custom domains, not linked anywhere.
- cloudflare.config.ts picks name/domains from the mode. Build+deploy: `npx vinext-cloudflare deploy --env staging`. First time only (secret missing): then `npx cf deploy --mode staging --prebuilt --secrets-file <file with TRACTOR_REPAIR_ADMIN_TOKEN=...>` and delete the file.
- Release gate: e2e 65/65, `BASE_URL=<staging> node scripts/loadtest.mjs` with 0 non-200, no 1102 / "promise created by a request" in `npx wrangler tail tractorrepaircost-staging`, and GraphQL workersInvocationsAdaptive showing no exceededResources.
- v5 attempt 2026-12-13: FAILED the gate on staging (CPU limit 1102 on ~9% of load-test requests, ~50% of idle page loads). Production stayed on bce4625b. See deploy-logs/v5-staging-result.md.

## v6 released to production, 2026-12-13 22:38 CT
- v6 = merge c622a7f (edge HTML cache in src/worker.ts). Production version 2b6fdbbe-fc7f-445c-94b6-2924abf54c94. Rollback: `npx wrangler rollback bce4625b-e48b-422c-a66b-73a3bd0055e0`.
- Production deploy: `npm run deploy:vinext` (default mode). Staging: `npx vinext-cloudflare deploy --env staging`.
- Pre-deploy D1 backup /workspace/trc-backups/d1-pre-v6-20261213-223815.sql, bookmark 00000011-00000000-00005141-2b6f9fb64e85058d40df98b881a9b42a.
- Prod light load 300 requests at concurrency 3: 300x 200, no 1102. Cached hits cost ~0 ms CPU; misses still measure ~10-70 ms CPU. Details: deploy-logs/v6-prod-result.md.

## v6.1 live, 2026-12-13 23:29 CT
- Production version 269edee9-edf7-466c-94b6-d0cf28f037c9 (trust strip restyle). Rollback: npx wrangler rollback 2b6fdbbe-fc7f-445c-94b6-2924abf54c94.
- Problem seen: the edge HTML cache (caches.default) survives deploys. For up to ~5 minutes after a deploy (300 s fresh window), cached HTML from the previous build can link the previous hashed CSS, which the new deploy deleted, so pages render unstyled. A zone purge did not work: the API token lacks Cache Purge permission.
- Fix committed in bd6d6ae, not yet deployed: the cache key includes the git build id, so each deploy starts with an empty HTML cache. Deploy it with the next release. Alternative: keep previous hashed assets.
- Details: deploy-logs/v61-prod-result.md.

## v6.2: sitemap 404 fix + build-id cache key (2026-12-13, live)

**Root cause of the 10 sitemap 404s:** `src/app/[brand]/model/[model]/page.tsx` validated the *brand* slug with the *model* slug regex (`^[a-z0-9]{1,40}$`, no hyphens), so every hyphenated brand (john-deere, new-holland, case-ih…) hit `notFound()` even though the sitemap legitimately listed it. Fix: `src/lib/slugs.ts` has separate brand/model patterns, `modelPageRows()` (used by the page) and `sitemapModelKeys()` (used by the sitemap, same data source `getAllPrices()`, skips unknown brands/invalid slugs and models with <3 prices). Sitemap can no longer list a URL the page rejects. Models with <3 prices stay noindex and are not in the sitemap.

**Tests:** `src/lib/slugs.test.ts` (35 unit tests total pass); `tests/e2e.mjs` requests every sitemap URL + its CSS and expects 200 ("sitemap urls all 200 (61)").

**Also included:** bd6d6ae (build id in HTML cache key, `/__trc_build/<id>/path`): after this deploy no stale-CSS window (first prod requests were all MISS, CSS 200).

**Staging** (tractorrepaircost-staging, version 4e2e7472-b498-4e58-90ec-02d740b0096f): e2e 66/66, 300-req load all 200 (0 1102), sitemap sweep 61/61 + CSS 200.

**Prod:** version **8a5f6ba7-3bcc-40fc-93e7-91f002f30ecc**. Rollback target: 269edee9-edf7-466c-94b6-d0cf28f037c9 (`npx wrangler rollback 269edee9-edf7-466c-94b6-d0cf28f037c9`). D1 backup: /workspace/trc-backups/d1-pre-v62-20261213-234219.sql; Time Travel bookmark 0000001d-00000028-00005141-81066361b49f38aca4bbe288684b7b2f.
Prod checks: smoke 17 URLs all 200; sitemap sweep 61/61 = 200 (19 model pages incl. john-deere/1025r, new-holland/1920), CSS cEdzRO0a.css 200 on all; 150-req load all 200 (0 1102; p50 26 ms, p95 113 ms); www→apex 301; /admin login 200; beacon present once; "351 prices" present. GraphQL: 208 requests, 0 errors, cpu p50 ~10.6 ms / p99 ~123 ms (same profile as v6; no 1102). Test rows cleaned (submissions/rate_events/admin_sessions = 0, seed_prices 351).

## v7 data expansion (2026-12-14, live)
- +82 sourced prices (351 -> 433). Branch data-expansion-v7 (commit 20dc961 + docs). Prod version 780b7ec7-a6d4-4174-9440-f0035c60d0b1; rollback: npx wrangler rollback 8a5f6ba7-3bcc-40fc-93e7-91f002f30ecc.
- Prices are bundled from src/data/prices.json (not read from D1). Adding data = update prices.json AND run node --import tsx scripts/write-search-index.ts (public/search.json), then deploy. Mirror in D1 seed_prices / migrations/d1/0003 (done).
- D1 backup: /workspace/trc-backups/d1-pre-data-expansion-20261214-082035.sql; bookmark 00000046-00000000-00005141-57bfb07f345cd1278f74725ab859a0d7.
- Note: tests/e2e.mjs submits test rows (x-trc-test only skips events). Clean by created_at window afterwards.

## SEO v8 (2026-12-14, live)
- Branch seo-v8, production version a5f3db2c-cd8b-40e6-8589-51b3ba917163 (code commit ed56671). Rollback: npx wrangler rollback 780b7ec7-a6d4-4174-9440-f0035c60d0b1.
- D1 backup /workspace/trc-backups/d1-pre-seo-v8-20261214-091018.sql; bookmark 0000004e-0000002a-00005141-ec4ea1a46192d42d6b5a9ecac63ce66d. No migration in this release.
- Page metadata now goes in <head> for every visitor (next.config.ts htmlLimitedBots). Do not remove it: without it the edge cache can store the version with title/description in a hidden div at the end of the body.
- COMMIT BEFORE YOU BUILD. The HTML edge cache key is the git HEAD short id. Deploying uncommitted changes reuses the previous key and serves old HTML.
- Titles, descriptions, intros, FAQ and Dataset JSON-LD all come from src/lib/seo.ts (seoStats). Sitemap lastmod comes from git (vite.config.ts defines __TRC_DATA_LASTMOD__ / __TRC_BUILD_DATE__).
- Missing-page events are logged in src/worker.ts, only for real 404 responses.
- Tests: x-trc-test:1 submissions are tagged [trc-test], hidden from the site, and e2e purges them via POST /api/admin/purge-test (admin session). Staging e2e is safe to run again.
- IndexNow: public/4d10a96fc02c9aaf3c730e583c838cdb.txt, submit with node scripts/seo/indexnow.mjs after data changes.
- Tools: scripts/seo/crawl.mjs <base> <out.json> (sitemap crawl), missload.mjs <base> <n> (cache-miss load, do not point at production casually: free-plan CPU limit gives ~1-4% 503 on cold renders), gql.mjs <script> <minutes> (CPU/errors from GraphQL), shots.mjs.
- Known: free-plan cold renders take ~27 ms CPU (limit 10 ms), so 1-4% of uncached requests can return 503 (error 1102). Workers Paid ($5/month) fixes it.
- Static assets served without the Worker: favicon.ico, apple-touch-icon.png, icon-192/512.png, og.png, IndexNow key (runWorkerFirst exclusions in cloudflare.config.ts).

## SEO v9 (2026-12-14, live)
- Branch seo-v9 (code commit 5ea0b30). Production version 8ad7115f-2c98-47a1-90d7-896ae27d2b59. Rollback: npx wrangler rollback a5f3db2c-cd8b-40e6-8589-51b3ba917163.
- Staging version ae69790e-2a47-4e1a-91ad-fff4bfc07ed8 passed first (e2e 91/91 on the second run; the first run hit a short window right after deploy where the old version still answered).
- D1 backup /workspace/trc-backups/d1-pre-seo-v9-20261214-113757.sql; bookmark 00000056-00000053-00005141-9f4e8e1f0fe725ec9af2affe6ca99440. No migration in this release.
- New pages: /guides, /guides/<repair> (8 guides), /data. Static file /data/tractor-repair-prices.csv is written by npm run build:vinext (scripts/write-search-index.ts) and served as a static asset (runWorkerFirst exclusion in cloudflare.config.ts). Changing prices.json needs a rebuild, which regenerates it.
- Guide text is in content/guides.ts and has no digits (a unit test enforces that). Every number on a guide page is computed from the price rows by src/lib/guides.ts.
- Titles: costTitle() now builds "Brand Repair Cost: $low-$high (N prices)" and drops pieces to stay at 64 characters or fewer. e2e checks every sitemap title is 70 or fewer.
- Re-run IndexNow after each release: node scripts/seo/indexnow.mjs
- CPU per cache-miss render (staging, sequential, tail): repair pages 26-37 ms median, guides about 11 ms, /guides and /data about 3 ms. Scripts: /workspace/seo/v9/cpu-by-page.sh, shots.mjs.

## Analytics v10 (2026-12-14, live)
- Branch analytics-v10 (commit 6083c42). Production version b6000456-9342-4778-8ed4-2f3058a68d88. Rollback: npx wrangler rollback 8ad7115f-2c98-47a1-90d7-896ae27d2b59.
- Cloudflare Web Analytics: the existing RUM site for tractorrepaircost.com (site tag fad06a9e4fba4a2d818090652f575d28) auto-injects its beacon once per page for browser visitors. CF_BEACON_TOKEN stays UNSET on prod on purpose; setting it would load a second beacon and double count. Staging (workers.dev) gets no auto-injection and has no beacon.
- First-party counts: migrations/d1/0004_event_counts.sql (event_counts day/event/source/count, UTC days). Browser tracker src/components/action-counts.tsx posts to POST /api/e (sendBeacon). Landing source kept in sessionStorage (trc_src). Admin read: GET /api/admin/counts?days=7 with "Authorization: Bearer <admin token>" or the admin cookie.
- Staging shares prod D1, so staging visits add to the same counts.
- Headless browsers (navigator.webdriver, HeadlessChrome UA) are not counted, so automated checks must override both to test counting.
- Report: /workspace/analytics/report.sh [days]. Browser check: /workspace/analytics/browser-check.mjs <base> <shotdir>.
- D1 backup /workspace/trc-backups/d1-pre-analytics-v10-prod-20261214-121107.sql.

## UX v11 (2026-12-14, live)
- Branch ux-v11 (rebased on analytics-v10; worktree /workspace/ux/repo). Production version 2f6a338b-3bdb-4ca0-952a-7b00a429c9d5. Rollback: npx wrangler rollback b6000456-9342-4778-8ed4-2f3058a68d88.
- Dark answer-first hero (src/components/landing-hero.tsx: LandingHero, StatsStrip, TableKey, HeroListCard) on brand, repair, /repairs, /labor-rates, /guides and guide pages. Home hero unchanged. Takeaway sentences and shop-label cleanup in src/lib/takeaways.ts (unit tested). Every number is computed from the rows.
- Staging f479fe2e: e2e 138/138 (new checks: no overflow at 390 on landing pages, hero answer, column keys, labor labels), loadtest 1200 requests 0 failures, CPU per cache-miss render at or below the analytics baseline (/workspace/ux/cpu-*.jsonl, cpu.sh, cpu-sum.py).
- Tail shows "Network connection lost" with no response status on some _rsc prefetch requests during headless e2e: these are client-cancelled prefetches, not 5xx. Hero links use prefetch={false}.
- D1 backup /workspace/trc-backups/d1-pre-ux-v11-20261214-135515.sql; bookmark 00000068-00000084-00005141-ecaf9562ad2561ad28860c90dbcb87ad. No migration.
- Prod: smoke 20 URLs 200 + CSS, sitemap 90/90 200, 150 light-load requests all 200 (p50 36 ms), beacon once, GraphQL 15 min: 366 requests, 0 errors. IndexNow 90 URLs accepted.

## Data v12 (branch data-v12, from ux-v11)
- Production version 960838f8-7ceb-4d39-9219-c277c74985da. Rollback: npx wrangler rollback 2f6a338b-3bdb-4ca0-952a-7b00a429c9d5.
- +158 sourced prices (433 -> 591). 180 candidates reviewed, 22 dropped (14 parts-only seal/cylinder prices under loader cylinder reseal, 5 seal-kit prices, 1 garden unit, 1 likely Australian dollars, 1 amount for a different model). Of the 158, 83 whole-job, 69 parts-only, 6 labor-only; parts and labor rows are shown separately and do not affect typical prices.
- Brand hero now names a costliest repair only among repairs with 10+ prices. e2e above-range quote raised to 15000.
- Staging 18c1f54d: e2e 138/138, loadtest 1200 requests 0 failures, no 5xx/1102 in tail. CPU medians (ms, cache miss) flat vs ux-v11: /kubota 16, /john-deere 18.5, /repairs/clutch-replacement 51, /repairs/hydraulic-cylinder-reseal 50, /repairs/loader-cylinder-reseal 35.
- D1 backup /workspace/trc-backups/d1-pre-data-v12-20261214-140701.sql; bookmark 00000069-00000054-00005141-fe6e99b696dcf1c3712f0c5951f2532a. No migration. D1 seed_prices not mirrored (site reads bundled JSON).
- Prod: smoke 20 URLs 200 (labor-rates only trips the old "poster)" text check on a hidden React key; visible text is clean), sitemap 118/118 200, 150 light-load requests all 200, tail 0 5xx/1102, beacon once, www 301. IndexNow 118 URLs accepted.

## UX v13 (branch ux-v13, from data-v12)
- Production version d75a6de4-dec8-4fa7-bea0-0d2ca87a1240. Rollback: npx wrangler rollback 960838f8-7ceb-4d39-9219-c277c74985da.
- Model pages stay at /<brand>/model/<slug> (existing indexed URLs). A model gets a page only with 3+ whole-job prices (MODEL_MIN_WHOLE_JOB in src/lib/slugs.ts): 17 pages. Thin model URLs 308 to the brand page and are dropped from the sitemap, search and all links (22 removed). New brand index /<brand>/models (6 brands). Price rows link the model when it has a page.
- /repair-or-replace: client-side calculator (src/lib/replace.ts, unit tested). Rules of thumb: under 25% of value repair, 25-50% judgment call, over 50% price a replacement. Quote compared with our typical/most-paid band (5+ prices) or range (3-4). Counts "calc_used" via POST /api/e (no migration; event_counts.event is text).
- Workers have no real clock at module init (Date is 1970): compute the year on the client.
- Staging 29cd3b47: e2e 161/161, loadtest 1200 requests 0 failures, tail 0 5xx/1102. Local A/B (same machine, v12 vs v13 builds) shows no render regression. Prod CPU medians (ms): /kubota 19, /john-deere 16, /kubota/clutch-replacement 38, /repairs/clutch-replacement 50.5, /repairs/hydraulic-cylinder-reseal 48.5, model page 15-18, /kubota/models 12, /repair-or-replace 3.5.
- D1 backup /workspace/trc-backups/d1-pre-ux-v13-20261214-144325.sql; bookmark 00000072-0000002a-00005141-0c2b249338ba32147e5e390f221ddfd1. No migration.
- Prod: smoke 23 URLs 200 (labor-rates only trips the hidden React-key "poster)" check), sitemap 103/103 200, 150 light-load all 200, tail 0 5xx/1102, beacon once, www 301, thin model 308. IndexNow 103 URLs accepted.

## Data v14 (branch data-v14, from ux-v13), 2026-12-19
- Production version 97d98f17-ca7c-4fe0-a4ed-8adda8d0160a (deployed 12:50 CT). Rollback: npx wrangler rollback d75a6de4-dec8-4fa7-bea0-0d2ca87a1240.
- 29 new verified forum/Reddit prices, 591 -> 620. Rows and review snippets: /workspace/data-expansion/r1219/ (new-rows.json, review-1219.csv).
- add_started is no longer counted when /add renders. The browser sends it on the first real interaction with the add form, once per session (src/components/add-started-counter.tsx, /api/events accepts add_started).
- Meta descriptions no longer start a sentence with lowercase "all quotes"/"all paid".
- Health check scripts (/workspace/trc-deploy/scripts/daily-health.py, /workspace/trc-hc-run.py) compare the homepage count with the live public CSV instead of D1 seed_prices.
- Staging d71ab933: e2e 161/161, load test 1200 requests 0 failures, tail all ok. Prod: smoke 23 URLs (labor-rates only trips the known hidden-text check), sitemap 107/107, load test 1200 requests 0 failures, tail 130 events all ok. IndexNow 107 URLs accepted.
- D1 backup /workspace/trc-backups/d1-pre-data-v14-20261219-124950.sql; bookmark 0000046d-00000038-00005146-6bc17de13e8e75ea34141b7208221e44.

## Data v15 (branch data-v15, from data-v14), 2026-12-20
- Production version d5fc035d-551c-45f5-93b0-b9a8a42f1818 (deployed 10:17 CT). Rollback: npx wrangler rollback 97d98f17-ca7c-4fe0-a4ed-8adda8d0160a.
- 35 new verified forum prices (31 TractorByNet, 4 Orange Tractor Talks), 620 -> 655. Of the 35: 20 whole-job, 14 parts-only, 1 labor-only. Rows and review snippets: /workspace/data-expansion/r1220/ (new-rows.json, review-1220.csv).
- Model name normalized: New Holland "T4 110" -> "T4.110".
- /labor-rates React key fixed (mobile list and desktop table keys now include the row index), so the hidden "poster)" text no longer appears in the page source.
- Empty-value placeholders changed from an em dash to "-" on labor rates, repairs, guides, brand, models, model pages and price rows.
- Visual QA on staging (version 1f7f0997-5b9f-4a12-b6a7-6393adcbaf4b): /, /new-holland, /labor-rates, /john-deere/model/4120, /kubota/model/b7100 clean at 1280 and 390, HTTP 200, CSS loaded, homepage 655, clean "-" placeholders on /labor-rates, no horizontal overflow.
- D1 backup /workspace/trc-backups/d1-pre-data-v15-20261220-101646.sql; bookmark 00000530-00000024-00005147-eaeb0c3ca41c6ba2e6c91842f4e7b672. No migration.
- Prod: smoke 26 URLs 200 + CSS, no "poster)" on /labor-rates, homepage "655 Real Prices", live CSV 655 rows, beacon once, www 301; sitemap 112/112 200; load test 1200 requests 0 failures plus 150 light-load requests all 200 (p50 28 ms); tail 301 events all ok (298 x 200, 1 x 301, 2 x 308), 0 5xx, 0 1102. IndexNow 112 URLs accepted.

## Data v16 (branch data-v16, from data-v15), 2026-12-20
- Production version 49cf1877-bf84-42f3-a72b-a0c129096c92 (deployed 22:42 CT). Rollback: npx wrangler rollback d5fc035d-551c-45f5-93b0-b9a8a42f1818.
- 42 new verified forum prices (37 TractorByNet, 3 Yesterday's Tractors, 2 Orange Tractor Talks), 655 -> 697. Of the 42: 19 whole-job, 20 parts-only, 3 labor-only. Rows and review snippets: /workspace/data-expansion/r1220b/ (new-rows.json, review-1220b.csv, fresh/ source pages fetched this run).
- Every source page was fetched again this run (HTTP 200) and each review snippet was checked verbatim against the fetched post text.
- Cleanliness audit of the existing 655 rows: no duplicates, no em dashes, no bad prices or URLs, no model casing variants. No fixes needed.
- D1 seed_prices held the older 433-row subset (all ids present in the bundled data). Appended the 42 new rows only (433 -> 475); existing rows untouched. The site reads bundled src/data/prices.json. Insert file: /workspace/data-expansion/r1220b/seed-v16-insert.sql.
- Staging 29f4ee18: homepage 697, CSV 697, e2e 161/161 on rerun (first run had 3 transient failures in the add-form checks).
- Prod: key pages 200, homepage "697 Real Prices", live CSV 697 rows with all 42 new ids, all 42 new rows render on their brand repair pages, sitemap 120/120 200, www 301, no em dashes.
- D1 backup /workspace/trc-backups/d1-pre-data-v16-20261220-223852.sql; bookmark 000005d4-00000000-00005148-6ccfbfbfff593c5d1a214117470844bf.

## Weekly cycle, 2026-12-21 (branch weekly-1221, from data-v16)
- Production version 079e6264-e85b-4e52-b8b1-0dfac1697429 (deployed 08:35 CT). Rollback: npx wrangler rollback 49cf1877-bf84-42f3-a72b-a0c129096c92.
- D1 seed_prices synced with src/data/prices.json: inserted the 222 missing rows with INSERT OR IGNORE (475 -> 697) and set model "T4 110" -> "T4.110" on one older row. Now 697 rows, 697 distinct ids, every field matches the bundled data. Backup /workspace/trc-backups/d1-pre-weekly-1221-20261221-083120.sql; bookmark before the sync 0000063a-00000000-00005148-8652f290c8db997bbcca8d07a61063bd. Insert file: /workspace/trc-weekly-1221/seed-sync-1221.sql.
- Redirects (308): /contact, /contact-us, /contacts and /about-us go to /about; /<brand>/<brand> goes to /<brand> for all 16 brand pages. No internal link produced /massey-ferguson/massey-ferguson (all 503 internal links on the 120 sitemap pages return 200), so it was an outside or guessed URL.
- Structured data: repair pages (brand+repair and /repairs/<repair>) output the BreadcrumbList twice, once from the page and once from the breadcrumb trail. Removed the duplicate; 62 sitemap pages affected, 0 now.
- Brand model index: "(1 Models)" and "1 Kioti models" now read "(1 Model)" and "1 Kioti model".
- DEPLOY.md: removed the 2 leftover em dashes.
- Checks: unit 61/61. Staging ac6b9871: e2e 161/161, load test 1200 requests 0 failures, sitemap 120/120 200. Prod: e2e 161/161, load test 1200 requests 0 failures, sitemap 120/120 200, CSV 697, homepage 697, redirects as expected, www 301, no em dashes, health check 28 URLs 200, max 0.19 s.
