// Cache-miss load: unique query string per request so the edge HTML cache never hits.
const base = process.argv[2].replace(/\/$/, "");
const n = Number(process.argv[3] || 120);
const paths = (await (await fetch(base + "/sitemap.xml")).text()).match(/<loc>[^<]+<\/loc>/g).map((m) => new URL(m.slice(5, -6)).pathname);
const stats = { total: 0, bad: [], ms: [] };
let i = 0;
async function worker(id) {
  while (i < n) {
    const k = i++;
    const path = paths[k % paths.length] + "?cb=" + Date.now() + "-" + k;
    const t = performance.now();
    const res = await fetch(base + path, { headers: { "x-trc-test": "1" } });
    await res.arrayBuffer();
    stats.ms.push(performance.now() - t);
    stats.total++;
    if (res.status !== 200 || res.headers.get("x-trc-cache") === "HIT") stats.bad.push(path + " " + res.status + " " + res.headers.get("x-trc-cache"));
  }
}
await Promise.all([worker(1), worker(2), worker(3)]);
stats.ms.sort((a, b) => a - b);
console.log(JSON.stringify({ total: stats.total, nonOkOrHit: stats.bad.slice(0, 5), nBad: stats.bad.length, p50: Math.round(stats.ms[Math.floor(stats.ms.length / 2)]), p95: Math.round(stats.ms[Math.floor(stats.ms.length * 0.95)]), max: Math.round(stats.ms[stats.ms.length - 1]) }));
