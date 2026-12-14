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

export default defineConfig({
  define: { __TRC_BUILD__: JSON.stringify(buildId()) },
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
