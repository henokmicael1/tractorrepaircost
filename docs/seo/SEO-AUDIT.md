# TractorRepairCost SEO audit and fixes (v8)

Run Dec 14, 2026 (CT). Branch `seo-v8` in /workspace/trc-deploy. Live on https://tractorrepaircost.com as Worker version **a5f3db2c-cd8b-40e6-8589-51b3ba917163**. Rollback target: `npx wrangler rollback 780b7ec7-a6d4-4174-9440-f0035c60d0b1` (v7). D1 backup before the release: /workspace/trc-backups/d1-pre-seo-v8-20261214-091018.sql (Time Travel bookmark 0000004e-0000002a-00005141-ec4ea1a46192d42d6b5a9ecac63ce66d).

Nothing here can promise page-one rankings. What it does is remove everything on our side that stops Google and Bing from finding, reading and trusting the pages. Ranking then depends on being indexed, links and time (see NEXT.md).

## What the audit found (before) and what changed

| # | Finding before | Fix shipped |
|---|---|---|
| 1 | **The biggest one: on brand, repair and model pages the title, meta description, canonical and Open Graph tags were not in the `<head>`.** They were streamed into a hidden `<div>` at the end of the body (78 KB into a 184 KB page). Lighthouse reported "Document does not have a meta description" (SEO 91). Our edge cache stored whichever version the first visitor got, so a crawler could get the hidden version. Link previews (Facebook, X, Slack) need these tags in the head. | `htmlLimitedBots: /.*/` in next.config.ts: every visitor and crawler gets the metadata in `<head>` of the first HTML. e2e checks this for a normal browser UA and for Googlebot's UA on 5 page types. |
| 2 | Titles were generic or lowercase ("Kubota dpf, def and egr (emissions) cost"), model and brand titles had no numbers or repair words, 2 meta descriptions were duplicated (/brands, /methodology). | Every title/description is built from the data. Brand+repair: `Kubota Clutch Replacement Cost: 11 Real Prices ($1,381–$6,718) | TractorRepairCost`. Repair: `Tractor Hydrostatic Transmission Repair Cost: 10 Real Prices | …`. Brand: `Kubota Tractor Repair Costs: 86 Real Prices by Repair | …`. Model: `John Deere 1025R Repair Costs: 4 Real Prices | …`. 80 of 80 titles and 80 of 80 descriptions are unique. Numbers come only from seoStats() over the same rows the page shows (whole-job prices). Unit tests cover it. |
| 3 | H1s did not use the search phrase on model pages ("How much do … cost?"); no explanatory text on price pages. | One H1 per page (80/80): "Kubota Clutch Replacement Cost", "John Deere 1025R Repair Costs", "Tractor Hydrostatic Transmission Repair Cost". Brand+repair, repair, brand and model pages open with a short paragraph generated from the data (count, range, median, middle half, paid vs quoted, years, models, dealer vs independent medians when each has 2+ prices). A visible "common questions" block (3 questions answered from the data) replaces the old FAQPage markup that was not visible on the page. |
| 4 | Only BreadcrumbList/FAQPage on 36 of 75 pages. | JSON-LD on 76 of 80 pages (the 4 without are About, Privacy, Methodology, Labor rates): Organization + WebSite with SearchAction (search works by URL: /repairs?q=) on the home page, BreadcrumbList on all price, brand, model and hub pages, **Dataset** on 49 price/model pages, FAQPage on 40 (answers are visible text), ItemList on brand, repairs and brands pages. No review or rating markup. All JSON-LD parses (0 errors), checked in the crawl and in e2e. |
| 5 | 6 orphan pages (john-deere/brakes, john-deere/pto, kubota/50-hour-service, kubota/fuel-system, kubota/pto, kubota/other). Some pages had 0 inbound links. | 0 orphans of 80. Average inbound internal links per page went from 10.8 to 25.9. Brand pages now list every repair type and every model with 3+ prices. Repair pages list every brand with 3+ prices (was 5). Brand+repair pages list all sibling repairs (was 6). Model pages link to their brand+repair pages and other models. Home page has Browse by repair, Most-reported price pages and Prices by model. Footer has popular brand and repair links. Breadcrumbs everywhere. 5 new all-brand repair pages (hydraulic pump, brakes, etc.) now exist because the data supports them (80 URLs, was 75). |
| 6 | favicon.ico and apple-touch-icon returned 404 (logged as console errors, Best Practices 96). Open Graph image was a 1600x500 photo on some pages and missing on 63 of 75. | public/favicon.ico (16/32/48), apple-touch-icon.png, icon-192/512, og.png (1200x630). Served straight from static assets (no Worker CPU). og:image and twitter image on 79 of 80 pages (only /labor-rates still uses its own og block, no image). Twitter card summary_large_image everywhere. |
| 7 | Sitemap `lastmod` was the request time ("now") on every URL, which Google learns to ignore. 'Kubota other' (a catch-all bucket) was in the sitemap and indexable. | lastmod is a real date: the day the price data last changed in git for data pages, the commit day for static pages. Catch-all "other" pages are noindex and out of the sitemap. Thin pages (under 3 whole-job prices) stay noindex. |
| 8 | not_found logger recorded real 200 pages. In D1: 6,809 not_found rows, **6,770 of them bogus** (6,604 with no path, the rest valid sitemap URLs). Cause: the not-found component was rendered and logged outside the response status, and its test-header skip did not work there. | Logging moved to src/worker.ts and fires only when the response status really is 404, for a human visitor, extensionless path, once per path per hour (max 20/hour). Verified on staging: 200 pages and wp-login.php are not logged, a real missing page is. The 6,770 bogus rows were deleted (the backup above still contains them). 39 real rows remain. Also: link prefetches and Lighthouse are no longer counted as visitors (add_started was being inflated). |
| 9 | Staging e2e wrote real submissions into the shared production D1, and **approving one made a fake $4,300 price show on the live site**. | Submissions made with x-trc-test: 1 are tagged "[trc-test]", are excluded from public prices, and e2e ends by calling the new admin-only POST /api/admin/purge-test, which deletes them and recent rate-limit rows. Verified: 0 submissions and 0 rate_events left after several e2e runs. |
| 10 | www to apex redirect, trailing slashes, staging noindex. | Already correct and verified: www 301 to the apex, /kubota/ 308 to /kubota, canonical on every page, 0 noindex on production (header or meta) across 80 URLs, staging sends X-Robots-Tag noindex. isStagingHost() has unit tests (only *.workers.dev), and e2e asserts noindex on staging and none on production. |

## Crawl of all sitemap URLs (production, after)

Files: /workspace/seo/crawl-after.csv and after-crawl.json (before: crawl-before.csv). Columns: status, lastmod, title, meta description, canonical, robots, H1, JSON-LD types, JSON validity, og:image.

| Check | Before (75 URLs) | After (80 URLs) |
|---|---|---|
| Non-200 | 0 | 0 |
| Missing title / description / canonical | 0 / 0 / 0 | 0 / 0 / 0 |
| Unique titles / descriptions | 75 / 73 | 80 / 80 |
| Pages with exactly one H1 | 75 | 80 |
| Pages with JSON-LD | 36 | 76 |
| Dataset / FAQPage | 0 / 21 | 49 / 40 |
| Invalid JSON-LD | 0 | 0 |
| og:image present | 12 | 79 |
| noindex on a sitemap URL | 0 | 0 |
| Orphans | 6 | 0 |
| sitemap lastmod | request time | real date |

Known small leftovers: /methodology description is 163 characters (3 over), /labor-rates has no og:image, 49 of 80 titles are over 70 characters (Google may cut the "| TractorRepairCost" end; the keyword part comes first).

## Lighthouse (mobile, simulated slow 4G, headless Chrome 13.8.0)

Before = production v7. After = production v8. Before runs were taken with a test header that blocked the analytics beacon (a console error), so Best Practices 96 was partly my own test; the meta-description failure and the 404 icon were real.

| Page | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| Home before | 99 | 100 | 96 | 100 | 1.8 s | 40 ms | 0 |
| Home after | 100 | 100 | 100 | 100 | 1.5 s | 20 ms | 0 |
| Brand+repair (kubota/clutch-replacement) before | 99 | 100 | 96 | **91** | 1.7 s | 50 ms | 0 |
| Brand+repair after | 96–100 (3 re-runs: 100, 95, 100) | 100 | 100 | **100** | 1.0–1.2 s | 50–260 ms (noisy) | 0 |
| Model (john-deere/model/1025r) before | 99 | 100 | 96 | **91** | 1.7 s | 0 ms | 0 |
| Model after | 100 | 100 | 100 | **100** | 1.0 s | 0 ms | 0 |

Core Web Vitals are already green. Remaining Lighthouse notes (not worth chasing yet): about 77 KB of unused JavaScript, one render-blocking stylesheet (40-170 ms). Raw JSON: /workspace/seo/lh-before, lh-after, lh-stage.

## Release gate and results

- Unit tests: 42 pass (new: seo.test.ts, prefetch/Lighthouse cases).
- Staging e2e (tests/e2e.mjs): **85/85** (was 66), run several times; it now also checks head metadata for browser and Googlebot UAs, JSON-LD parses, icons 200, real 404, sitemap lastmod, noindex on staging / none on production, and purges its own rows.
- Staging load test (300 URLs, two passes each): usually 0 failures; some runs show 0.7% to 5% HTTP 503 (error 1102, CPU limit) on uncached dynamic URLs (/add, /check, unique query strings).
- Sitemap sweep with CSS check: 80/80 = 200 on staging and on production.
- D1 backup: /workspace/trc-backups/d1-pre-seo-v8-20261214-091018.sql.
- Production deploy: version a5f3db2c. Smoke: 80/80 sitemap URLs 200, CSS 200, favicon/apple icon/og/robots/IndexNow key all 200, www 301, no noindex.
- Production load test with wrangler tail running: **not clean**. In two runs of 1,200 requests each, roughly 1% returned 503 (4 failures in the concurrent pass of each run, plus some in the sequential pass) (Worker exceeded CPU, error 1102), all on uncached URLs made unique with ?n= (/add, /check, a few price pages). 0 exceptions other than CPU. I kept v8 live instead of rolling back, because v7 does the same: before deploying, the same style of cache-miss traffic against v7 gave 10 of 240 (4%) 1102 errors on production. v8 cold renders cost about 25% more CPU than v7 (median about 27 ms vs 21 ms on cold pages, both well over the free plan's 10 ms), but real visitors mostly get cached pages (cached hits cost about 0 ms). The fix for this is the $5/month Workers Paid plan (see NEXT.md item 2). Rollback is one command if you want it anyway.
- Edge cache stale window raised from 1 day to 7 days (src/worker.ts), so a crawler returning after a quiet day still gets a cached page while a fresh one is built in the background.

## IndexNow, site: check, Search Console

- IndexNow: key file https://tractorrepaircost.com/4d10a96fc02c9aaf3c730e583c838cdb.txt (200). Submitted all 80 sitemap URLs to https://api.indexnow.org/indexnow: **HTTP 202 Accepted** (accepted, key validation is asynchronous). Re-run any time with `node scripts/seo/indexnow.mjs`.
- site:tractorrepaircost.com: could not be confirmed. Google answered the automated query with its "unusual traffic" page, Bing ignored the operator and returned unrelated results, and the web search tool returned nothing. The site went live Dec 13, so zero indexed pages is expected. Check by hand in a browser, or better in Search Console once verified.
- Google Search Console: needs Henok's Google sign-in. DNS TXT verification looks possible through the API: the Cloudflare token can read the zone's DNS records and a test POST reached validation (HTTP 400 "DNS name is invalid" for my empty test body) instead of a 403, so write access is very likely. I did not create any record. What is needed: Henok signs in to https://search.google.com/search-console, adds a **Domain** property for tractorrepaircost.com, and gives me the `google-site-verification=...` string; I add it as a TXT record on the root, he clicks Verify, then submits https://tractorrepaircost.com/sitemap.xml. Bing Webmaster Tools can import the property from Search Console in one click.

## Files

- Code: branch seo-v8 (commits listed in git log), scripts in scripts/seo/ (crawl, cache-miss load, GraphQL CPU check, screenshots, indexnow).
- /workspace/seo: before/after crawls (JSON and CSV), Lighthouse JSON, screenshots (shots-prod, 390 px and desktop for home, brand, brand+repair and model; no horizontal overflow on any), IndexNow result, tail logs.
