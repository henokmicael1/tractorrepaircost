# v6 production result (2026-12-13 ~10:38-10:46 PM CT): LIVE

- Decision by parent: promote v6 despite miss CPU above 10 ms (staging had 0 errors).
- Code: c622a7f code (v6 8de0daf + staging-mode config). Production deploy used the default mode: worker tractor-repair-cost, custom domains tractorrepaircost.com + www, entrypoint src/worker.ts, no noindex on the apex.
- Pre-deploy backup: /workspace/trc-backups/d1-pre-v6-20261213-223815.sql (1,279,188 bytes). D1 Time Travel bookmark: 00000011-00000000-00005141-2b6f9fb64e85058d40df98b881a9b42a
- Rollback target: bce4625b-e48b-422c-a66b-73a3bd0055e0 (not used).
- Deployed 22:38 CT. New production version: 2b6fdbbe-fc7f-445c-94b6-2924abf54c94
- Smoke: 15/15 URLs 200 (/, /repairs, /repairs/clutch-replacement, /kubota, /branson/model/3510, quote result, /search.json, /about, /privacy, /add, /robots.txt, /sitemap.xml, /kubota/clutch-replacement, /labor-rates, /brands). Home shows "351 prices". Canonicals use https://tractorrepaircost.com. www -> apex 301. /admin 200 with password form. Beacon injected once for a browser UA.
  - noindex notes: /check and /add are noindex by design (also disallowed in robots.txt). /branson/model/3510 is noindex because it has fewer than 3 prices (existing thin-page rule); model pages with 3+ prices (e.g. /kubota/model/l3901) are index,follow.
- Light load: 300 requests, concurrency 3, x-trc-test: 1, half with unique query strings to force misses. 300x 200, 0 non-200, 0 error 1102. Cache: 131 MISS, 129 HIT, 40 not cached (/add, /search.json). Latency p50 28 ms, p95 142 ms, max 388 ms.
- Cloudflare GraphQL for tractor-repair-cost since deploy: 313 requests, all "success", 0 errors, 0 exceededResources. CPU p50 9.05 ms, p90 32.6 ms, p99 131 ms (microseconds in API: 9051 / 32624 / 131079).
- wrangler tail: sampled only part of traffic (30 of ~300 in the load test, 27 records in the miss/hit run). In what it captured: all ok, 0 exceededCpu, 0 "promise created by a request that has since ended". Sampled CPU: misses p50 27 ms (max 73), hits p50 0 ms. Misses are still over the 10 ms free-plan limit on paper, but no 1102 occurred.
- Extra miss/hit check: 84 requests, 84x 200, 42 MISS / 42 HIT.
- D1 cleanup: no test rows. submissions 0, rate_events 0, admin_sessions 0, no events since deploy start.
- Screenshots: /workspace/trc-v6-live-shots/
