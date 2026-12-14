# v6.1 (home trust strip restyle) — LIVE, 2026-12-13 ~23:20-23:38 CT

- Code: cherry-pick of c998710 onto c2b92b6 -> d3bc0ee (only src/app/page.tsx). Unit 32/32, build OK.
- Staging (tractorrepaircost-staging, version 2a114bc6-9d19-45f0-9aae-0bb6af25a258):
  - e2e run 1: 60/65, 5 "no overflow" failures on / — stale cached HTML from the previous staging build linked /_next/static/css/BwJsUp4I.css, which 404s, so the page rendered unstyled.
  - e2e run 2: 58/65 — submission tests failed because the earlier run's rate-limit rows were still in the shared D1.
  - After the stale entry refreshed (~5 min) and test rows were cleaned, e2e run 3: 65/65.
  - Load: 300 requests, concurrency 3, 300x 200, 0 non-200, 0 error 1102 (127 HIT, 130 MISS, 3 STALE, 40 uncached).
- Backup before prod: /workspace/trc-backups/d1-pre-v61-20261213-232933.sql; bookmark 0000001a-0000002e-00005141-1e7b08ad01cb8fdd119cf9fe214d66a7.
- Prod deploy 23:29 CT: version 269edee9-edf7-466c-94b6-d0cf28f037c9. Rollback target 2b6fdbbe-fc7f-445c-94b6-2924abf54c94 (not used).
- Incident: right after the deploy, cached (STALE) prod HTML still referenced BwJsUp4I.css (404), so cached pages were unstyled for up to ~5 minutes. Zone purge_everything failed: Authentication error (token lacks Cache Purge). Stale entries refreshed on their own by ~23:35 CT. At 23:35 a sweep of all 61 sitemap URLs found 0 pages referencing the old CSS (deploy-logs/v61-prod-css-check.txt). No rollback.
- Smoke (after refresh): 15/15 URLs 200, each page's CSS returns 200, canonicals on https://tractorrepaircost.com, home shows the new "At a glance" strip. www -> apex 301, /admin login 200, beacon once.
- Light load: 150 requests, concurrency 3: 150x 200, 0 non-200, 0 1102. wrangler tail (sampled 30 records): all ok/200, 0 exceededCpu, 0 "since ended". GraphQL since deploy: 240 requests, all success, 0 errors.
- Cleanup: deleted 6 e2e submissions, 10 rate_events, 1 admin session (05:29 UTC). Left 2 not_found events for "/" at 05:34 UTC (not from our tests).
- Odd: 10 model URLs in sitemap.xml return 404 (e.g. /john-deere/model/1025r, /new-holland/model/1920) although seed_prices has 3-7 rows for those models. Pre-existing, not caused by v6.1; needs a look.
- Future fix committed, NOT deployed: bd6d6ae keys the HTML edge cache by git build id (vite define __TRC_BUILD__), so a new deploy never reads HTML cached by the previous build. Local preview: MISS then HIT. Ship it with the next release.
- Screenshots: /workspace/trc-v6.1-live-shots/
