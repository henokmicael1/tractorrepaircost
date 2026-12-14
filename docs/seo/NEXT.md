# What moves TractorRepairCost toward page one (next 3–6 months)

Written Dec 14, 2026 after the v8 SEO release. Demand figures are from /workspace/keyword-research (Google Keyword Planner data via free tools, Dec 13).

## Honest picture first

- The exact phrases Henok named ("kubota clutch replacement cost", "john deere 1025r hydrostatic transmission repair cost") have almost no search volume (clutch cost phrases: about 10–20 a month in the US; tractor repair cost itself is below Google's reporting threshold). Page one for these is realistic because few good pages answer them, but they will not bring many visitors. The bigger prize is the long tail around them: about 14,000–17,000 US searches a month on non-local tractor repair topics, plus thousands of model-specific searches.
- A one-week-old domain with 0 backlinks usually takes weeks just to be indexed and months to rank. Nobody can promise a position. The best leading indicators are pages indexed, impressions in Search Console, and first links.
- Searches peak April–June (about 1.3–1.4x average, ~2x for brand terms) and bottom out Dec–Jan. Aim to have the pages indexed and the first links in place by **March 2027**.
- I could not check who currently ranks for the target queries (the search tool returned nothing this run). Do that in Search Console once it has data; do not assume.

## Ranked plan

### Do first (weeks 0–2)

1. **Verify Google Search Console and Bing Webmaster Tools** (needs Henok's Google sign-in; DNS TXT route described in SEO-AUDIT.md). Submit the sitemap, then use URL Inspection > Request indexing on the 10 best pages (home, /repairs, /brands, /kubota, /john-deere, /kubota/clutch-replacement, /repairs/clutch-replacement, /repairs/hydrostatic-transmission, /repairs/injectors, /john-deere/model/1025r). Effort: 20 minutes of Henok's time. Without this we are blind: no queries, no indexing errors.
2. **Turn on Workers Paid ($5/month, needs Henok's yes).** Cold page renders take about 27 ms of CPU against the free plan's 10 ms, and about 1–4% of uncached requests fail with error 1102 (HTTP 503). A crawler visiting 80 uncached pages will hit some of those, and Google backs off sites that return 5xx. This is the single cheapest fix for crawl reliability. Do it before the forum posts and before asking Google to index.
3. **Post the forum and Reddit introductions** already drafted (SAM-21). Real people linking and visiting is how a new site gets crawled quickly. Keep the tone plain and human, one link per post, answer every comment.
4. Small fixes for the next release: add an og:image to /labor-rates, shorten the /methodology description to under 160 characters, re-run `node scripts/seo/indexnow.mjs` after each data update.

### Content that matches what people actually search (weeks 2–12)

5. **Fill the data gaps for the model-level searches.** The 1025R page has 4 prices and none for the hydrostatic transmission, so "john deere 1025r hydrostatic transmission repair cost" is only matched loosely. Target list: the 30 most common compact and utility models (Kubota BX/B/L/M series, John Deere 1023E/1025R/2025R/3025E/4044M, Mahindra 1626/2638/4540, Kioti CK/DK/NX, LS MT/XJ, New Holland Boomer, Massey GC) times the 6 most searched repairs (clutch, hydrostatic transmission, hydraulic pump/cylinder, injectors, engine rebuild, DPF/emissions). A model page only goes in the sitemap at 3+ sourced prices, so the unit of progress is "model + repair with 3 sourced prices". Sources: TractorByNet, Orange Tractor Talks, Green Tractor Talk (ask the moderators first; it blocks automated reading), r/tractors, r/johndeere, r/Kubota, Facebook group posts you are allowed to quote, and prices owners submit with an invoice photo. Every price keeps its source link.
6. **Add a model × repair page type** (for example /john-deere/model/1025r/hydrostatic-transmission) once there are enough rows. It is the exact shape of the target query and does not exist yet. Build it at the same time as item 5 so it launches with real numbers.
7. **Write one useful guide per top repair (12 repairs, 600–900 words each).** What it is, symptoms, what drives the price, dealer vs independent, what to ask the shop, DIY time and parts cost range, with our numbers embedded and linked. This is original content the forum threads do not have and it earns the head terms ("tractor clutch replacement cost", "hydrostatic transmission repair cost"). Start with clutch, hydrostatic transmission and hydraulic pump. Use repairContent in content/repairs.ts as the source; keep every number tied to the data.
8. **A public landing page for the quote checker**: "Is my tractor repair quote fair?" Indexable, explains the three outcomes (below, usual, above), links to the 12 repair pages. /check is noindex today because it is a tool with query strings.
9. **Parts-only and labor-only comparisons** ("kubota clutch kit price", "tractor hydraulic pump price"). Some rows already exist as parts/labor prices. These pages are also where the affiliate links (revenue plan item 1) fit naturally.

### Links and mentions (months 1–6)

10. **A citeable data page**: "Tractor repair costs 2027: what 500+ owners paid" with a downloadable CSV (Dataset markup is already on the price pages, a CSV with a stable URL makes it eligible for Google Dataset Search and gives journalists something to cite). Pitch it to farm and hobby-farm media (Hobby Farms, Successful Farming, Farm Progress, Small Farm Canada, Tractor-focused YouTubers and podcasts). Journalist request services (Qwoted, Featured, Source of Sources) for "tractor repair cost" questions are free to join.
11. **Be useful where the questions already are.** Answer "is this quote fair?" threads on TractorByNet, Orange Tractor Talks, Reddit and Facebook groups with the actual range and a link, only when it genuinely answers the question and the forum's rules allow links. Many links will be nofollow, but they bring the readers who later link.
12. **Tractor YouTubers and bloggers**: offer the quote checker as a free link in video descriptions for repair videos. A small embeddable "quote check" widget with a link back works for blogs.
13. **Extension offices and farm-supply sites**: ask for a place on "resources" or "cost of ownership" pages. The methodology page (sources, no copied posts) is what makes this credible.
14. **Repair shop directory (revenue plan step 2)** brings its own links: shops linking to their listing.

### Keep improving the pages we have (ongoing)

15. **Refresh monthly**: each data release updates the sitemap lastmod, re-runs IndexNow and refreshes the intro numbers automatically. Add new prices weekly, not in one big drop; steady freshness helps.
16. **Trust signals**: a named author and email on About (already says Henok runs it), a "how we checked this price" note next to each source, and a visible last-checked date per price page. Google rates cost advice on whether people can see who is behind it and where numbers come from.
17. **Watch Search Console weekly** (a routine can pull queries and pages through the API once access exists): look for queries with impressions but no clicks (title rewrite), pages with clicks but low position (add content and links), and "Crawled, currently not indexed" (thin pages: merge or add data).
18. **Technical watch list**: keep cold-render CPU down (page weight is 180 KB of HTML including the embedded RSC data; trimming it would cut CPU), keep staging noindex, never let a test write to the live database again (fixed in v8). If Workers Paid is on, revisit the 5-minute fresh window so owner-approved prices show sooner.

## What to measure

- Pages indexed (Search Console > Pages) out of 80: target 60+ by week 4, 80 by week 8.
- Impressions and average position for the 20 target queries (the model + repair phrases above).
- Referring domains: target 10 real ones by month 3, 25 by month 6.
- Quote checks and price submissions per week (the real outcome, not clicks).
