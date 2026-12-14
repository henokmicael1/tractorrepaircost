# v6 staging result (2026-12-13 ~10:30-10:50 PM CT) — functional PASS, CPU-on-miss gate NOT met; NOT promoted

- Code: merge c622a7f (v6 8de0daf on top of 3a70364). Kept staging mode config in cloudflare.config.ts; changed entrypoint to ./src/worker.ts and runWorkerFirst per v6. db.ts = v6's (boolean flag, schema only if events table missing, no module-level promise). Unit 32/32, build OK.
- Staging: tractorrepaircost-staging, version 7105806c-a9a1-4191-92d2-2b86e85d9146 (noindex, same D1).
- e2e: 65/65. scripts/loadtest.mjs: sequential x2 0/600 non-200, concurrency 5 x2 0/600 non-200. cpu-profile: 13 routes x2, all 200 (miss then HIT). Clean miss/hit run: 120 unique URLs x2 = 240 requests, 240x 200, MISS/HIT header 120/120.
- Cloudflare GraphQL staging window: 1913 requests, 0 errors, 0 exceededResources (no 1102), 13 clientDisconnected. CPU all requests p50 0.6 ms, p90 15 ms, p99 68 ms.
- wrangler tail: 0 "exceeded CPU", 0 "promise created by a request that has since ended".
- CPU ms per route (wrangler tail cpuTime, integer ms), clean run:
  / MISS p50 16 p99 102 | HIT 0/0
  /repairs/clutch-replacement MISS p50 30 p99 89 | HIT 0/0
  /kubota (brand) MISS p50 10 p99 36 | HIT 0/0
  /branson/model/3510 MISS p50 10 p99 99 | HIT 0/0
  quote result MISS p50 13 p99 105 | HIT 0/0
  /kubota/clutch-replacement MISS p50 19 p99 57 | HIT 0/0
  /repairs MISS p50 11 p99 84 | HIT 0/1
  /brands MISS p50 9 p99 18 | HIT 0/0
  ALL MISS n=119 p50 13 p99 102 | ALL HIT n=80 p50 0 p99 1
- Gate: misses are NOT comfortably under 10 ms (p50 9-30, p99 18-105). Hits cost ~0 ms. No failures were observed despite that. Not promoted per the stated rule. Production still bce4625b-e48b-422c-a66b-73a3bd0055e0.
- Cleanup: deleted 6 test submissions, 10 rate_events, 1 admin session from prod D1 (since 04:29:13 UTC). 4 not_found events (null query) in that window were left: they come from real bot probes on old prod, not from tests (tests send x-trc-test).
- Screenshots (from staging): /workspace/trc-v6-shots/
