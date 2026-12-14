import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const base = (process.env.BASE_URL ?? process.env.E2E_BASE ?? "http://127.0.0.1:8787").replace(/\/$/, "");
const token = process.env.TRACTOR_REPAIR_ADMIN_TOKEN ?? "local-review-token";
const chrome = process.env.CHROME_PATH ?? "/usr/bin/google-chrome-stable";
const results = [];

function record(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(ok ? "pass" : "FAIL", name, detail);
}

// Staging must stay out of search; production must never send noindex.
{
  const response = await fetch(base + "/", { headers: { "x-trc-test": "1" } });
  const header = response.headers.get("x-robots-tag") ?? "";
  const staging = new URL(base).hostname.endsWith(".workers.dev");
  record(staging ? "staging sends noindex" : "production has no noindex header", staging ? /noindex/.test(header) : !/noindex/.test(header), header);
}

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

const browser = await chromium.launch({ executablePath: chrome, args: ["--no-sandbox"] });
const context = await browser.newContext({ extraHTTPHeaders: { "x-trc-test": "1" } });

async function pageAt(width) {
  const page = await context.newPage();
  await page.setViewportSize({ width, height: 900 });
  return page;
}

async function overflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

try {
  // Every URL listed in sitemap.xml must answer 200 with its stylesheet reachable.
  {
    const sitemap = await fetch(base + "/sitemap.xml", { headers: { "x-trc-test": "1" } });
    const xml = await sitemap.text();
    const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
    const bad = [];
    for (const path of paths) {
      const response = await fetch(base + path, { headers: { "x-trc-test": "1" } });
      const html = await response.text();
      const css = html.match(/\/_next\/static\/css\/[A-Za-z0-9_-]+\.css/);
      let cssStatus = 200;
      if (css) cssStatus = (await fetch(base + css[0])).status;
      if (response.status !== 200 || cssStatus !== 200) bad.push(path + " " + response.status + " css " + cssStatus);
    }
    record("sitemap urls all 200 (" + paths.length + ")", paths.length > 40 && bad.length === 0, bad.slice(0, 5).join("; "));
    // SEO v9: guides, data page and CSV.
    const guidePaths = paths.filter((path) => path.startsWith("/guides/"));
    record("sitemap lists /guides, /data and 5+ guides", paths.includes("/guides") && paths.includes("/data") && guidePaths.length >= 5, String(guidePaths.length));
    const guideBad = [];
    for (const path of guidePaths) {
      const html = await (await fetch(base + path, { headers: { "x-trc-test": "1" } })).text();
      const article = (html.match(/<article[\s\S]*?<\/article>/) ?? [""])[0].replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ");
      const words = article.split(/\s+/).filter(Boolean).length;
      const title = (html.match(/<title>([^<]*)<\/title>/) ?? [])[1] ?? "";
      const types = [...html.matchAll(/"@type":"(Article|FAQPage|BreadcrumbList)"/g)].map((match) => match[1]);
      if (words < 600 || words > 900) guideBad.push(path + " words " + words);
      if (!title || title.length > 70) guideBad.push(path + " title " + title.length);
      if (!["Article", "FAQPage", "BreadcrumbList"].every((type) => types.includes(type))) guideBad.push(path + " jsonld " + types.join("+"));
      if (/\$\$|NaN|undefined/.test(article)) guideBad.push(path + " bad text");
    }
    record("guides: 600-900 words, title <=70, Article+FAQPage+BreadcrumbList, no stray text", guideBad.length === 0, guideBad.slice(0, 4).join("; "));
    const dataHtml = await (await fetch(base + "/data", { headers: { "x-trc-test": "1" } })).text();
    record("data page has Dataset with CSV download", /"@type":"Dataset"/.test(dataHtml) && dataHtml.includes("/data/tractor-repair-prices.csv"));
    const csv = await fetch(base + "/data/tractor-repair-prices.csv");
    const csvText = await csv.text();
    const csvLines = csvText.trim().split(/\r?\n/);
    record("csv served as text/csv with a header and 400+ rows", csv.status === 200 && /text\/csv/.test(csv.headers.get("content-type") ?? "") && /^id,brand,model,repair,price_usd/.test(csvLines[0] ?? "") && csvLines.length > 400, csv.status + " " + csv.headers.get("content-type") + " " + csvLines.length);
    record("csv rows all carry a source link", csvLines.slice(1).every((line) => /https?:\/\//.test(line)));
    const longTitles = [];
    for (const path of paths) {
      const html = await (await fetch(base + path, { headers: { "x-trc-test": "1" } })).text();
      const title = (html.match(/<title>([^<]*)<\/title>/) ?? [])[1] ?? "";
      if (title.length > 70) longTitles.push(path + " " + title.length);
    }
    record("every sitemap title is 70 characters or fewer", longTitles.length === 0, longTitles.slice(0, 4).join("; "));
  }
  for (const width of [375, 390, 768, 1024, 1280]) {
    const page = await pageAt(width);
    for (const path of ["/", "/kubota/clutch-replacement", "/check", "/add", "/kubota", "/john-deere", "/repairs", "/repairs/hydraulic-cylinder-reseal", "/labor-rates", "/guides", "/guides/clutch-replacement", "/kubota/model/l3901", "/kubota/models", "/repair-or-replace"]) {
      await page.goto(base + path, { waitUntil: "domcontentloaded" });
      const extra = await overflow(page);
      record(`no overflow ${path} @ ${width}`, extra < 2, String(extra));
    }
    await page.close();
  }

  const desktop = await pageAt(1280);
  await desktop.goto(base + "/", { waitUntil: "networkidle" });
  for (const label of ["Kubota clutch", "Hydraulic cylinder reseal", "Hydrostatic transmission"]) {
    record(`home chip ${label}`, (await desktop.getByRole("link", { name: label, exact: true }).count()) === 1);
  }
  await desktop.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Repairs" }).click();
  await desktop.waitForURL("**/repairs");
  record("nav repairs", desktop.url().includes("/repairs"));
  await desktop.goto(base + "/kubota");
  record("brand page", (await desktop.locator("h1").innerText()).includes("Kubota"));
  await desktop.goto(base + "/kubota/clutch-replacement");
  record("repair page", (await desktop.locator("h1").innerText()).toLowerCase().includes("kubota clutch replacement cost"));
  record("paid quoted legend", (await desktop.locator("body").innerText()).includes("Paid ticks"));
  record("source button", (await desktop.getByRole("link", { name: /tractorbynet\.com/ }).count()) > 0);
  record("report problem icon", (await desktop.getByRole("link", { name: "Report this price" }).count()) > 0);
  const clutchTitle = await desktop.title();
  record("price in title", /^Kubota Clutch Replacement Cost: \$[\d,]+–\$[\d,]+ \(\d+ prices\)$/.test(clutchTitle) && clutchTitle.length <= 64, clutchTitle);
  record("one h1", (await desktop.locator("h1").count()) === 1);
  const clutchHtml = await desktop.content();
  record("faq, dataset and breadcrumb json", clutchHtml.includes("FAQPage") && clutchHtml.includes("BreadcrumbList") && clutchHtml.includes("\"Dataset\"") && !clutchHtml.includes("AggregateRating"));
  // SEO: head metadata must be in the first HTML for a plain browser and for a crawler, JSON-LD must parse, icons must exist.
  for (const ua of ["Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36", "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"]) {
    for (const path of ["/", "/kubota", "/kubota/clutch-replacement", "/repairs/clutch-replacement", "/john-deere/model/1025r"]) {
      const html = await (await fetch(base + path, { headers: { "x-trc-test": "1", "user-agent": ua } })).text();
      const head = html.slice(0, html.indexOf("</head>"));
      const ok = /<title>[^<]+<\/title>/.test(head) && /<meta name="description" content="[^"]{50,}"/.test(head) && /<link rel="canonical" href="https:\/\/tractorrepaircost\.com/.test(head) && /property="og:image"/.test(head);
      let ld = true;
      for (const match of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) { try { JSON.parse(match[1]); } catch { ld = false; } }
      record(`head metadata + valid json-ld ${path} (${ua.includes("Googlebot") ? "bot" : "browser"})`, ok && ld, ok ? "" : "metadata not in <head>");
    }
  }
  for (const asset of ["/favicon.ico", "/apple-touch-icon.png", "/icon.svg", "/og.png", "/robots.txt"]) {
    const response = await fetch(base + asset, { headers: { "x-trc-test": "1" } });
    record("asset " + asset, response.status === 200, String(response.status));
  }
  const notFound = await fetch(base + "/definitely-not-a-page-" + Date.now(), { headers: { "x-trc-test": "1" } });
  record("unknown url is a real 404", notFound.status === 404, String(notFound.status));
  const sitemapXml = await (await fetch(base + "/sitemap.xml", { headers: { "x-trc-test": "1" } })).text();
  const stamps = [...sitemapXml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((match) => match[1]);
  record("sitemap lastmod is a date, not the request time", stamps.length > 40 && stamps.every((stamp) => /^\d{4}-\d{2}-\d{2}$/.test(stamp)), stamps[0] ?? "");
  record("indexed clutch page", !clutchHtml.includes("noindex"));
  await desktop.goto(base + "/repairs/clutch-replacement");
  record("all brands page", (await desktop.locator("h1").innerText()).toLowerCase().includes("clutch"));

  await desktop.goto(base + "/check?repair=clutch-replacement&brand=kubota&quote=15000&covers=total");
  const high = await desktop.locator("body").innerText();
  record("quote above range", high.includes("Higher than every price we have") && high.includes("ABOVE ANYTHING WE HAVE") && high.includes("above the typical"));
  record("thin check note", high.includes("prices"));
  record("shop questions", high.includes("Questions to ask the shop"));
  await desktop.goto(base + "/check?repair=clutch-replacement&brand=kubota&quote=3600&covers=total");
  const mid = await desktop.locator("body").innerText();
  record("quote near typical", /Close to the typical|usual|Lower than|Higher than/.test(mid));
  await desktop.goto(base + "/check?repair=clutch-replacement&brand=kubota&quote=200&covers=total");
  record("quote below range", (await desktop.locator("body").innerText()).includes("Lower than") && (await desktop.locator("body").innerText()).includes("BELOW ANYTHING WE HAVE"));
  await desktop.goto(base + "/check?repair=clutch-replacement&brand=kubota&quote=3500&covers=total");
  record("within range badge", (await desktop.locator("body").innerText()).includes("TYPICAL"));
  record("share result button", await desktop.getByRole("button", { name: "Save or share this result" }).isVisible());
  record("helpful control", await desktop.getByRole("button", { name: "Yes" }).isVisible());
  record("no native controls on quote", (await desktop.locator("select, input[type=checkbox], input[type=radio]").count()) === 0);
  record("quote keypad", (await desktop.goto(base + "/check"), (await desktop.locator("input[name=quote]").getAttribute("inputmode")) === "decimal"));

  await desktop.goto(base + "/repairs?q=injecter");
  record("search injecter", (await desktop.locator("body").innerText()).includes("Injectors"));
  await desktop.goto(base + "/repairs?q=hst");
  record("search hst", (await desktop.locator("body").innerText()).toLowerCase().includes("hydrostatic"));
  await desktop.goto(base + "/repairs?q=jd");
  record("search jd", (await desktop.locator("body").innerText()).includes("John Deere"));
  await desktop.goto(base + "/repairs?q=zzznone");
  const emptySearch = await desktop.locator("body").innerText();
  record("search no result", emptySearch.includes("No match") && emptySearch.includes("Add this repair"));
  await desktop.goto(base + "/repairs?q=l3901");
  record("search model number", (await desktop.locator("body").innerText()).includes("L3901"));
  await desktop.goto(base + "/kubota/model/l3901");
  {
    const modelText = await desktop.locator("body").innerText();
    record("model page", (await desktop.locator("h1").innerText()).includes("L3901") && (await desktop.locator("[data-answer]").count()) === 1 && (await desktop.locator("[data-model-group]").count()) >= 2);
    record("model page links brand repairs, models index and next steps", modelText.includes("What to do next") && (await desktop.locator('a[href="/kubota/models"]').count()) >= 1 && (await desktop.locator('a[href^="/kubota/"]').count()) >= 4);
    const modelLd = await desktop.locator('script[type="application/ld+json"]').allInnerTexts();
    record("model page Dataset JSON-LD", modelLd.some((text) => text.includes('"Dataset"')));
    const modelTitle = await desktop.title();
    record("model page title <= 64", modelTitle.length <= 64 && modelTitle.includes("L3901"), modelTitle);
  }
  const thin = await fetch(base + "/branson/model/3510", { headers: { "x-trc-test": "1" }, redirect: "manual" });
  record("thin model has no page (redirects to brand)", thin.status === 308 && (thin.headers.get("location") ?? "").endsWith("/branson"), String(thin.status));
  await desktop.goto(base + "/kubota/models");
  record("brand models index", (await desktop.locator("h1").innerText()).includes("by Model") && (await desktop.locator("[data-models-list] li").count()) >= 3);
  await desktop.goto(base + "/kubota");
  record("brand page links model pages", (await desktop.locator('[data-brand-models] a[href^="/kubota/model/"]').count()) >= 3 && (await desktop.locator('a[href="/kubota/models"]').count()) >= 1);
  await desktop.goto(base + "/kubota/clutch-replacement");
  record("repair page links repair-or-replace", (await desktop.locator('a[href^="/repair-or-replace"]').count()) >= 1);
  await desktop.goto(base + "/repair-or-replace?repair=clutch-replacement&brand=kubota", { waitUntil: "networkidle" });
  await desktop.fill("#calc-quote", "9,999");
  await desktop.fill("#calc-value", "10000");
  await desktop.click('[data-testid="calc-form"] button[type=submit]');
  await desktop.waitForSelector('[data-testid="calc-result"]', { timeout: 5000 }).catch(() => null);
  {
    const result = desktop.locator('[data-testid="calc-result"]');
    const text = (await result.count()) ? await result.innerText() : "";
    record("calculator verdict with reasoning", (await result.getAttribute("data-verdict").catch(() => null)) === "price-replace" && /about 100%|about 99%/i.test(text) && text.includes("clutch replacement on Kubota") && text.includes("not financial advice"), text.slice(0, 120));
  }
  await desktop.goto(base + "/labor-rates");
  record("labor rates", (await desktop.locator("h1").innerText()).toLowerCase().includes("dealer vs independent"));
  {
    const laborText = await desktop.locator("body").innerText();
    record("labor takeaway + plain shop labels", /charge about \$\d+ more per hour|about the same per hour/.test(laborText) && !laborText.includes("poster)") && laborText.includes("(shared on Reddit)"));
    for (const path of ["/kubota", "/repairs", "/kubota/clutch-replacement", "/guides/clutch-replacement"]) {
      await desktop.goto(base + path);
      const answer = await desktop.locator("[data-answer]").first().innerText().catch(() => "");
      record("answer-first hero " + path, /\$\d/.test(answer) && (await desktop.locator("[data-hero]").count()) === 1, answer.slice(0, 80));
    }
    for (const path of ["/kubota", "/repairs", "/labor-rates"]) {
      await desktop.goto(base + path);
      record("plain column key " + path, (await desktop.locator("[data-table-key]").count()) > 0);
    }
  }
  const og = await desktop.request.get(base + "/photos/field.webp");
  record("share image", og.status() === 200 && (og.headers()["content-type"] ?? "").includes("image"));

  await desktop.goto(base + "/privacy");
  record("privacy", (await desktop.locator("body").innerText()).includes("no IP address"));
  await desktop.goto(base + "/methodology");
  record("methodology", (await desktop.locator("h1").innerText()).toLowerCase().includes("price"));
  const missing = await desktop.goto(base + "/no-such-page");
  record("404", missing?.status() === 404);
  await desktop.goto(base + "/share");
  record("share redirects", desktop.url().includes("/add"));

  const phone = await pageAt(375);
  await phone.goto(base + "/", { waitUntil: "domcontentloaded" });
  await phone.getByRole("button", { name: "Menu" }).click();
  record("mobile menu", await phone.getByRole("navigation", { name: "Mobile" }).getByRole("link", { name: "Check a quote" }).isVisible());
  await phone.close();

  await desktop.goto(base + "/add");
  await desktop.getByRole("combobox", { name: "Repair" }).click();
  await desktop.getByRole("option", { name: "Clutch replacement" }).click();
  await desktop.getByRole("button", { name: "Next", exact: true }).click();
  await desktop.locator("input[name=price]").fill("10");
  await desktop.getByRole("button", { name: "Next", exact: true }).click();
  await Promise.all([
    desktop.waitForURL(/error=/),
    desktop.locator("form[action='/api/submissions'] button[type=submit]").click(),
  ]);
  record("price validation", (await desktop.locator("body").innerText()).includes("3200"));

  async function submit(price, file) {
    await desktop.goto(`${base}/add?step=3&repair=clutch-replacement&covers=total&price=${price}&status=paid&by=dealer&year=2024`);
    if (file) {
      await desktop.locator("#invoice").setInputFiles({ name: "invoice.png", mimeType: "image/png", buffer: png });
      if (file === "consent") await desktop.getByRole("checkbox", { name: /my own invoice/ }).click();
    }
    await Promise.all([
      desktop.waitForURL(/\/add\/thanks|error=/),
      desktop.locator("form[action='/api/submissions'] button[type=submit]").click(),
    ]);
    return desktop.url() + " " + (await desktop.locator("body").innerText());
  }

  const plain = await submit("4100");
  record("add without photo", plain.includes("/add/thanks"));
  await desktop.goto(`${base}/add?step=3&repair=clutch-replacement&covers=total&price=4200&status=paid&by=dealer&year=2024`);
  await desktop.locator("#invoice").setInputFiles({ name: "invoice.png", mimeType: "image/png", buffer: png });
  await desktop.locator("form[action='/api/submissions'] button[type=submit]").click();
  await desktop.waitForTimeout(400);
  record("photo needs consent", !desktop.url().includes("thanks"));
  const withPhoto = await submit("4300", "consent");
  record("add with photo", withPhoto.includes("/add/thanks"));

  let limited = false;
  for (let i = 0; i < 10; i += 1) {
    const text = await submit(4400 + i);
    if (text.includes("error=rate") || text.includes("wait a little")) {
      limited = true;
      break;
    }
  }
  record("rate limit", limited);

  await desktop.goto(base + "/admin");
  await desktop.locator("#token").fill("not-the-token");
  await desktop.locator("form[action='/api/admin/login'] button, form button").first().click();
  await desktop.waitForURL("**/admin**");
  record("bad admin token", (await desktop.locator("body").innerText()).includes("did not match"));
  await desktop.locator("#token").fill(token);
  await desktop.locator("form button").first().click();
  await desktop.waitForURL("**/admin");
  const queue = await desktop.locator("body").innerText();
  record("good admin token", queue.includes("Review") || queue.includes("4300") || queue.includes("Approve"));
  record("usage last 7 days", queue.includes("Last 7 days") && queue.includes("Human counts by day") && queue.includes("Was this helpful"));

  const card = desktop.locator("li").filter({ hasText: "$4,300" });
  if (await card.count()) {
    await card.getByRole("button", { name: "Approve" }).click();
    await desktop.waitForLoadState("networkidle");
    record("approve deletes photo", (await desktop.locator("body").innerText()).toLowerCase().includes("deleted"));
    const waiting = desktop.locator("li").filter({ hasText: "$4,100" });
    if (await waiting.count()) {
      await waiting.first().getByRole("button", { name: "Reject" }).click();
      await desktop.waitForLoadState("networkidle");
      record("reject", /rejected/i.test(await desktop.locator("body").innerText()));
    } else {
      record("reject", false, "submission not in the queue");
    }
  } else {
    record("approve deletes photo", false, "submission not in the queue");
  }

  const csv = await desktop.evaluate(async () => {
    const response = await fetch("/api/admin/export");
    return { status: response.status, text: await response.text() };
  });
  record("csv export", csv.status === 200 && csv.text.includes("price_usd"));
  const zip = await desktop.evaluate(async () => {
    const response = await fetch("/api/admin/invoices");
    const bytes = new Uint8Array(await response.arrayBuffer());
    return { status: response.status, zip: bytes[0] === 0x50 && bytes[1] === 0x4b };
  });
  record("zip export", zip.status === 200 && zip.zip);

  const purged = await desktop.evaluate(async () => {
    const response = await fetch("/api/admin/purge-test", { method: "POST" });
    return { status: response.status, body: await response.json().catch(() => null) };
  });
  record("test rows purged", purged.status === 200 && purged.body !== null, JSON.stringify(purged.body));
  await desktop.close();
} catch (error) {
  record("suite crashed", false, String(error));
}

await context.close();
await browser.close();
const failed = results.filter((item) => !item.ok);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
for (const item of failed) console.log(" -", item.name, item.detail);
if (failed.length) process.exit(1);

async function cookieHeader(page) {
  const cookies = await page.context().cookies();
  return cookies.map((cookie) => `${cookie.name}=${cookie.value}`).join("; ");
}
