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
