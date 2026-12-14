// usage: node crawl.mjs <base> <out.json>  -- crawls every sitemap URL (path rewritten onto base)
const base = process.argv[2].replace(/\/$/, "");
const out = process.argv[3];
const H = { "x-trc-test": "1", "user-agent": "Mozilla/5.0 (compatible; trc-seo-crawl)" };
const xml = await (await fetch(base + "/sitemap.xml", { headers: H })).text();
const locs = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => ({ loc: (m[1].match(/<loc>([^<]+)<\/loc>/) || [])[1], lastmod: (m[1].match(/<lastmod>([^<]+)<\/lastmod>/) || [])[1] || null }));
const attr = (html, re) => (html.match(re) || [])[1] || null;
const rows = [];
let i = 0;
async function worker() {
  while (i < locs.length) {
    const item = locs[i++];
    const path = new URL(item.loc).pathname;
    const res = await fetch(base + path, { headers: H, redirect: "manual" });
    const html = await res.text();
    const ld = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    const types = []; let ldOk = true;
    for (const raw of ld) { try { const j = JSON.parse(raw.replace(/&quot;/g, '"')); for (const n of Array.isArray(j) ? j : [j]) { if (n["@graph"]) for (const g of n["@graph"]) types.push(g["@type"]); else types.push(n["@type"]); } } catch { ldOk = false; } }
    const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => m[1].replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim());
    rows.push({
      path, lastmod: item.lastmod, status: res.status,
      title: attr(html, /<title>([^<]*)<\/title>/),
      description: attr(html, /<meta name="description" content="([^"]*)"/),
      canonical: attr(html, /<link rel="canonical" href="([^"]*)"/),
      robots: attr(html, /<meta name="robots" content="([^"]*)"/),
      xrobots: res.headers.get("x-robots-tag"),
      h1: h1s, h1count: h1s.length,
      og: !!attr(html, /<meta property="og:title" content="([^"]*)"/), ogImage: attr(html, /<meta property="og:image" content="([^"]*)"/),
      twitter: attr(html, /<meta name="twitter:card" content="([^"]*)"/),
      jsonld: types, jsonldValid: ld.length === 0 ? null : ldOk,
      links: [...html.matchAll(/<a [^>]*href="(\/[^"#?]*)"/g)].map((m) => m[1]),
    });
  }
}
await Promise.all([worker(), worker(), worker(), worker()]);
rows.sort((a, b) => a.path.localeCompare(b.path));
import fs from "node:fs";
fs.writeFileSync(out, JSON.stringify(rows, null, 1));
const dup = (k) => { const m = new Map(); for (const r of rows) m.set(r[k], (m.get(r[k]) || 0) + 1); return [...m.values()].filter((n) => n > 1).length; };
console.log(JSON.stringify({ urls: rows.length, non200: rows.filter((r) => r.status !== 200).length, noTitle: rows.filter((r) => !r.title).length, noDesc: rows.filter((r) => !r.description).length, dupTitles: dup("title"), dupDescs: dup("description"), noCanon: rows.filter((r) => !r.canonical).length, badH1: rows.filter((r) => r.h1count !== 1).length, noLd: rows.filter((r) => !r.jsonld.length).length, badLd: rows.filter((r) => r.jsonldValid === false).length, noOg: rows.filter((r) => !r.og).length, noindex: rows.filter((r) => /noindex/.test((r.robots||"") + (r.xrobots||""))).length, noLastmod: rows.filter((r)=>!r.lastmod).length }));
