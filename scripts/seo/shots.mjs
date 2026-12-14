import { chromium } from "/workspace/trc-deploy/node_modules/playwright-core/index.mjs";
const base = process.argv[2]; const out = process.argv[3];
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const ctx = await browser.newContext({ extraHTTPHeaders: { "x-trc-test": "1" } });
for (const [name, path] of [["brandrepair", "/kubota/clutch-replacement"], ["model", "/john-deere/model/1025r"], ["home", "/"], ["brand", "/kubota"]]) {
  for (const [label, width, height] of [["390", 390, 844], ["desktop", 1280, 900]]) {
    const page = await ctx.newPage();
    await page.setViewportSize({ width, height });
    await page.goto(base + path, { waitUntil: "networkidle" });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    await page.screenshot({ path: out + "/" + name + "-" + label + ".png", fullPage: label === "390" ? false : false });
    await page.screenshot({ path: out + "/" + name + "-" + label + "-full.png", fullPage: true });
    console.log(name, label, "overflow", over);
    await page.close();
  }
}
await browser.close();
