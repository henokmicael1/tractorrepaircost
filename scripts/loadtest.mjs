/**
 * Hit public pages on a workerd preview. Fails on any status other than 200.
 * Usage: BASE_URL=http://127.0.0.1:8787 node scripts/loadtest.mjs
 */
const base = (process.env.BASE_URL ?? "http://127.0.0.1:8787").replace(/\/$/, "");

const paths = [
  "/",
  "/repairs",
  "/brands",
  "/check",
  "/add",
  "/methodology",
  "/about",
  "/privacy",
  "/labor-rates",
  "/kubota",
  "/john-deere",
  "/kubota/clutch-replacement",
  "/repairs/clutch-replacement",
  "/repairs/hydraulic-cylinder-reseal",
  "/repairs/injectors",
  "/check?repair=clutch-replacement&brand=kubota&quote=200&covers=total",
  "/check?repair=clutch-replacement&brand=kubota&quote=3500&covers=total",
  "/check?repair=clutch-replacement&brand=kubota&quote=7889&covers=total",
  "/branson/model/3510",
  "/repairs?q=hst",
  "/repairs?q=zzznone",
];

const extra = [];
for (let i = 0; extra.length + paths.length < 300; i += 1) {
  extra.push(paths[i % paths.length] + (paths[i % paths.length].includes("?") ? `&n=${i}` : `?n=${i}`));
}
const urls = [...paths, ...extra].slice(0, 300).map((path) => base + path);

async function hit(url) {
  const started = performance.now();
  const response = await fetch(url, { headers: { "x-trc-test": "1" } });
  const ms = performance.now() - started;
  if (response.status !== 200) {
    return { url, status: response.status, ms, ok: false };
  }
  await response.arrayBuffer();
  return { url, status: 200, ms, ok: true };
}

async function run(label, list, concurrency) {
  const failures = [];
  const times = [];
  if (concurrency === 1) {
    for (const url of list) {
      const result = await hit(url);
      times.push(result.ms);
      if (!result.ok) failures.push(result);
    }
  } else {
    let index = 0;
    async function worker() {
      while (index < list.length) {
        const current = index;
        index += 1;
        const result = await hit(list[current]);
        times.push(result.ms);
        if (!result.ok) failures.push(result);
      }
    }
    await Promise.all(Array.from({ length: concurrency }, () => worker()));
  }
  times.sort((a, b) => a - b);
  const sum = times.reduce((total, value) => total + value, 0);
  const report = {
    label,
    count: list.length,
    failures: failures.length,
    avgMs: Math.round(sum / times.length),
    p95Ms: Math.round(times[Math.floor(times.length * 0.95)] ?? 0),
    maxMs: Math.round(times[times.length - 1] ?? 0),
  };
  console.log(JSON.stringify(report));
  if (failures.length) {
    console.log(failures.slice(0, 8).map((item) => `${item.status} ${item.url}`).join("\n"));
  }
  return failures.length === 0;
}

const once = urls;
const twice = [...urls, ...urls];
const sequential = await run("sequential x2", twice, 1);
const concurrent = await run("concurrency 5 x2", twice, 5);
if (!sequential || !concurrent) process.exit(1);
console.log(`load test passed (${once.length} urls, two passes each)`);
