import { defineConfig } from "vite";
import vinext from "vinext";
import { execSync } from "node:child_process";
import { cloudflare } from "@cloudflare/vite-plugin";

// Cache namespace for src/worker.ts: changes with every commit, so a deploy never reads HTML cached by an older build.
function buildId(): string {
  try {
    return execSync("git rev-parse --short=12 HEAD").toString().trim();
  } catch {
    return Date.now().toString(36);
  }
}

function gitDay(args: string): string {
  try {
    return execSync(`git log -1 --format=%cs ${args}`).toString().trim() || new Date().toISOString().slice(0, 10);
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

// Sitemap lastmod values. Real change dates from git, never the request time.
export default defineConfig({
  define: {
    __TRC_BUILD__: JSON.stringify(buildId()),
    __TRC_DATA_LASTMOD__: JSON.stringify(gitDay("-- src/data/prices.json content")),
    __TRC_BUILD_DATE__: JSON.stringify(gitDay("")),
  },
  plugins: [
    vinext(),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
});
