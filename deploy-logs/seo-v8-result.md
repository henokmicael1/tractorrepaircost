# SEO v8 release, 2026-12-14
Staging: ec76918b..01f44e2d, e2e 85/85, sitemap sweep 80/80 200. Production: a5f3db2c-cd8b-40e6-8589-51b3ba917163 (rollback 780b7ec7-a6d4-4174-9440-f0035c60d0b1).
Production smoke: 80/80 sitemap URLs 200 with CSS 200, icons/og/IndexNow key 200, www 301, 0 noindex.
Production load (300 urls x2 x2 runs, uncached ?n= URLs, tail running): ~1% 503 (error 1102 CPU limit) on /add, /check, some price pages; same failure mode as v7 (10/240 measured on v7 before deploy). Kept live; see docs/seo/SEO-AUDIT.md.
IndexNow: 80 URLs, HTTP 202.
