/**
 * Hit each public route twice on a workerd preview and print wall time plus
 * the x-trc-cache header. Wall time is not Cloudflare CPU time. CPU milliseconds
 * show up only in the Workers log on a real isolate.
 *
 * Usage: BASE_URL=http://127.0.0.1:8787 node scripts/cpu-profile.mjs
 */
const base = (process.env.BASE_URL ?? "http://127.0.0.1:8787").replace(/\/$/, "");
const paths = [
  "/",
  "/repairs",
  "/repairs/clutch-replacement",
  "/kubota",
  "/kubota/clutch-replacement",
  "/branson/model/3510",
  "/labor-rates",
  "/methodology",
  "/about",
  "/privacy",
  "/brands",
  "/check",
  "/check?repair=clutch-replacement&brand=kubota&quote=7889&covers=total",
];

for (const path of paths) {
  const times = [];
  for (let pass = 1; pass <= 2; pass += 1) {
    const started = performance.now();
    const response = await fetch(base + path, { headers: { "x-trc-test": "1" } });
    await response.arrayBuffer();
    const ms = Math.round(performance.now() - started);
    times.push({ pass, status: response.status, cache: response.headers.get("x-trc-cache") ?? "-", ms });
  }
  console.log(JSON.stringify({ path, times }));
}
