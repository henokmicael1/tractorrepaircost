# v5 staging result (2026-12-13 ~10:11-10:20 PM CT) — FAIL, NOT deployed to production

- Code: merge 195dd33 (v5 d707071 + deploy branch). db.ts kept from deploy branch: no module-level promise, no schema-apply (migrations own schema). unit 32/32, build OK.
- Staging worker: tractorrepaircost-staging, https://tractorrepaircost-staging.henokmicael1.workers.dev, version 79a86e52-0500-406b-ba92-5b3600e37f21, same D1, no custom domains, previewUrls off, X-Robots-Tag noindex (middleware, *.workers.dev only). Deploy: npx vinext-cloudflare deploy --env staging (fails only on missing secret for a new worker), then npx cf deploy --mode staging --prebuilt --secrets-file <tmp file> (file deleted).
- e2e vs staging: 65 passed, 0 failed.
- scripts/loadtest.mjs: sequential x2: 43/600 non-200 (all 503); concurrency 5 x2: 137/600 non-200 (all 503).
- Cloudflare GraphQL (workersInvocationsAdaptive, staging, whole test window): 1494 requests; success 1303, exceededResources (error 1102, CPU limit) 130, clientDisconnected 61. CPU time p50 11.3 ms, p99 105 ms on successes; exceeded requests sit at the 10 ms cap. Wall p50 80 ms.
- wrangler tail: 12x "Worker exceeded CPU time limit", 0x "promise created by a request that has since ended" (the v4 bug is fixed).
- Idle check afterwards, 8 sequential GETs each: staging /repairs/clutch-replacement 1/8 ok, /kubota/clutch-replacement 3/8, /check 4/8, /about 5/8, /repairs/injectors 3/8. Same URLs on old production (bce4625b): 40/40 ok.
- Old production baseline 03:03-03:46Z (5556 requests): 0 exceeded; p50 10.2 ms, p99 127 ms. So v5 CPU per page is above the Workers Free 10 ms limit often enough that about half of page loads fail.
- Production untouched: still bce4625b-e48b-422c-a66b-73a3bd0055e0 (12d4d22).
- Cleanup: deleted 6 e2e submissions, 10 rate_events, 1 admin session, 33 events (since 04:11:25 UTC) from prod D1.
- Staging screenshots (for design review only): /workspace/trc-v5-staging-shots/
