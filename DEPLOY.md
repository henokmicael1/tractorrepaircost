# Deploy TractorRepairCost on Cloudflare

Do not run these against production until you mean to. They replace the imported seed prices and leave owner submissions and usage events alone.

```bash
export CLOUDFLARE_API_TOKEN=...
export CLOUDFLARE_ACCOUNT_ID=e7579b6e7e056390c77212cae0da9e29

# Skip if the database tractor-repair-cost already exists.
npx wrangler d1 create tractor-repair-cost

# Applies 0001_init.sql, 0002_events.sql, and 0003_seed_prices.sql.
# 0003 deletes and reinserts only seed_prices. It is safe to run again:
#   npx wrangler d1 execute tractor-repair-cost --remote --file=migrations/d1/0003_seed_prices.sql
npx wrangler d1 migrations apply tractor-repair-cost --remote

npx wrangler secret put TRACTOR_REPAIR_ADMIN_TOKEN
# Optional, when you have a Cloudflare Web Analytics token:
# npx wrangler secret put CF_BEACON_TOKEN

npm run deploy:vinext
```

`0003_seed_prices.sql` is built from `prices_combined.csv` by `npx tsx scripts/seed-prices.ts`. Rows with `audit_status` of `removed` are skipped. Stored price types are `whole_job`, `parts_only`, and `labor_only`.

After the workers.dev suite passes, add the apex and www routes and deploy again.

```bash
BASE_URL=https://tractor-repair-cost.<subdomain>.workers.dev TRACTOR_REPAIR_ADMIN_TOKEN='...' node tests/e2e.mjs
```
