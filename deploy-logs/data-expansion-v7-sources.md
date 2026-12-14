# Data expansion v7 (Dec 14, 2026): sources and reliability

82 new rows (351 -> 433), from 73 distinct pages. Staged in new-prices.csv (column source_url, column quote = exact text from the page). Every quote was re-fetched and string-matched against the live page, and the price figure was checked to be inside the quote. The "6-7K to fix the HST" row (L4330) was checked by hand: the price comes from the thread title.

## Sources used
| Source | Rows | Reliability |
|---|---|---|
| TractorByNet (tractorbynet.com forums) | 53 | Medium. Owner posts quoting a dealer or showing a bill. Mostly "dealer quoted", some "paid". Dates are the post date. |
| Orange Tractor Talks | 11 | Medium. Same type, Kubota-focused. |
| Yesterday's Tractors forums | 10 | Medium-low. Older and vintage tractors, plus some second-hand "dealer told me" stories. |
| reddit.com (r/kubota, r/tractors, r/johndeere) | 6 | Medium. Dates come from the thread, not shown in the page text, so month is left blank. |
| Net Tractor Talk, NewAgTalk | 2 | Medium. |

Reliability notes: all rows are verified=0 (no invoice photo). kind = paid only when the poster says they paid or were billed; otherwise quoted. Rows with unknown model keep model empty. Where the job date is not stated (second-hand stories) job_year is empty.

## New things
New brands: Ford (3), Bobcat (4). New repair types: 50 Hour Service (8), Engine Replacement (2), Electrical System (2), Valve Adjustment (1), Clutch Cable Repair (2). New models include Bobcat CT225, Kubota L2501/B2601/L4701/B2100, JD 5525/7400/1025R brakes, Mahindra 3616/3650P, Kioti CK2510/CK3510H and others.

## Found but not used
- GreenTractorTalk: many good threads (dealer repair estimates, 1025R axle seal, 1023E knuckle quote), but the site answers fetches with a proof-of-work bot check (HTTP 202), so the page cannot be loaded to verify the figure. Not bypassed. Search-engine excerpts are not enough for our rule.
- Cost guides with ranges and no single invoice (Madison Tractor Split table, Tractor Parts Central, EquipBook, farmersequipment.org, tractor-ranch.com): ranges for a repair class, not a brand+model price. Good only for context.
- Dealer maintenance plans (Hutson) and parts-seller list prices (Story City Hydro, Abilene Machine): not repairs on a specific model, or tiers unclear.
- Forum posts in CAD (Ontario etc.), lawn/garden tractors (X330, GT235, G1800, ZT transmissions), skid steers: out of scope.
- Hourly labor rates (not repairs, not loaded because they belong in labor-rates.json): Kubota dealer CA $175/h (reddit r/kubota 1ke7owo, 2025), JD dealer $185/h (reddit r/johndeere 1qb5mpk), Case IH dealer IL $168/h (NewAgTalk tid 1095791), JD dealer MN up to $210/h (NewAgTalk tid 1151029), Kubota dealer $160/h (OTT l4760dhst-service-call-charges), Issaquah Honda/Kubota shop rates page. Worth adding to the labor rates page.

## Ideas for ongoing refresh
1. Weekly: new threads on tractorbynet / orangetractortalks / mytractorforum / r/kubota / r/johndeere / r/tractors with "$" and "dealer quoted", via the search tool, then the same quote-verify script.
2. Owner submissions with invoice photos (Verified badge) are the best long-term source.
3. Dealer service pages with flat prices (50-hour service packages) refreshed monthly.
4. Ask GreenTractorTalk moderators for permission/feed, since it is the richest source we cannot fetch.

## Important finding for the team
The live site reads prices from src/data/prices.json bundled at build time, NOT from D1 seed_prices. D1 insert alone shows nothing. public/search.json is also generated at build time and committed: run node --import tsx scripts/write-search-index.ts before deploying (vinext-cloudflare deploy does not run it). Both were updated and deployed.
