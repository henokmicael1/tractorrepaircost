# TractorRepairCost

Mobile-first pages of real prices tractor owners paid for repairs. A shop quote can be compared with those prices. New prices stay hidden until the owner approves them.

The site name and domain live in one place: `site` in `src/config.ts`. A page is published when a repair has at least `site.minPrices` whole-job prices (default 5). Parts links and the ad slot are in that same file.

## Run

```bash
npm install
npm run dev
```

Open `/admin` and enter the review token. The published site reads that token from `TRACTOR_REPAIR_ADMIN_TOKEN`. Prices people share stay hidden until they are approved. The review page can download every submission as a CSV and the invoice photos as a zip.

## Load a new CSV

Put the file anywhere and run:

```bash
npm run import -- path/to/prices.csv
```

You can pass more than one file. With no path, the script reads `data/prices_vetted.csv`.

The file needs a brand, a repair, a source URL, and a price (`price_usd`, or `price_low` and `price_high` when `price_usd` is blank). Model, year, shop or DIY, and paid-versus-quoted are used when they are present. Rows without a usable price or a source link are skipped. Whole-job rows (`price_type` total) decide whether a page exists and what the typical price is. Forum post text is never saved.

The script rewrites `src/data/prices.json`. Commit that file, then publish again so the live site picks it up.
