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

