# TractorRepairCost

Mobile-first pages of real prices tractor owners paid for repairs. A shop quote can be compared with those prices. New prices stay hidden until the owner approves them.

The site name and domain live in one place: `site` in `src/config.ts`. The page threshold is `site.minPrices` (default 5). Set `MIN_PRICES=15` when you are ready for the launch threshold. Parts links and the ad slot are in that same file.

## Run

```bash
npm install
npm run dev
```

Open the site, then open `/admin` to approve prices people share. On this computer the review page uses a sample viewer so you can try it. The published site checks a real Cursor sign-in.

## Load a new CSV

Put the file anywhere and run:

```bash
npm run import -- path/to/prices.csv
```

You can pass more than one file. With no path, the script reads every CSV in `data/samples/`.

The file needs the same kind of columns as the samples: brand, repair, a price (`price_usd` or `price_low` / `price_high`), and a source `url`. Model, year, shop or DIY, state, and paid-versus-quoted are used when they are present. Rows without a usable price or a source link are skipped. Brand and repair names are cleaned. Forum post text is never saved.

The script rewrites `src/data/prices.json`. Commit that file, then publish again so the live site picks it up.
