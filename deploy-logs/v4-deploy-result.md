# v4 deploy result (2026-12-13, CT)

- Code: merge commit 9ce7eb5 on branch deploy-v4 = 12d4d22 (production deploy config) + 542aa72 (v4 bundle). Kept domains, no CF_BEACON_TOKEN declaration, db.ts no cross-request schema promise.
- npm ci OK, unit tests 32/32 pass, vinext build OK.
- D1 migration 0003_seed_prices applied ~21:46 CT: seed_prices = 351 rows. submissions/events untouched.
- Deployed ~21:46 CT as Worker version 7489dd1b-af98-4cd4-b578-b006be8be9ed.
- Right after deploy: home 200 and shows "351 prices"; www 301 -> apex; /admin 200 login form; beacon injected once for browser UAs.
- e2e vs production: 65 passed, 0 failed (deploy-logs/e2e-v4.log).
- Then 600 sequential GETs over 300 URLs: 339x200, 2x308 (/share), 116x404 (guessed URLs: brand "unknown" and model pages that don't exist), 136x503 (Cloudflare error 1102, CPU limit exceeded), 7x500. After that every page returned 500/503.
- wrangler tail: "[vinext] Server render error: Error: This promise was created by a request that has since ended..." i.e. the cross-request promise bug is back in v4, plus CPU overruns (1102).
- ROLLED BACK ~21:54 CT to bce4625b-e48b-422c-a66b-73a3bd0055e0 (12d4d22). Home 200 on repeated checks afterwards, beacon once, www redirect OK.
- D1 NOT restored via time travel: data is not corrupt; restoring would drop later events. seed_prices (351) is left in place; the old code doesn't read it.
- Cleanup: deleted 6 e2e submissions, 10 rate_events, 1 admin_session (all 03:47 UTC), and 20 not_found rows from the GET sweep. Left 13 add_started events from 03:50-03:53 UTC, which look like the separate review browsing /add.
- Pre-deploy: rollback target bce4625b-e48b-422c-a66b-73a3bd0055e0; D1 bookmark 00000007-00000016-00005141-b531c741e1f238a82990b16149f74e70; export /workspace/trc-backups/d1-pre-v4-20261213-214513.sql.
- Before redeploying v4: find the promise shared across requests (likely something new in v4; db.ts fix was kept) and bring CPU per request under the free-plan limit.
