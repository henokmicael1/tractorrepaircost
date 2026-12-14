import { bindings, defineConfig, defineWorker } from "cf/config";

// Production: tractorrepaircost.com. Staging (`--env staging`): separate Worker on workers.dev only, same D1.
export default defineConfig(({ mode }) => {
  const staging = mode === "staging";
  return {
    accountId: "e7579b6e7e056390c77212cae0da9e29",
    worker: defineWorker({
      name: staging ? "tractorrepaircost-staging" : "tractor-repair-cost",
      ...(staging ? { workersDev: true, previewUrls: false } : { domains: ["tractorrepaircost.com", "www.tractorrepaircost.com"] }),
      entrypoint: "./src/worker.ts",
      compatibilityDate: "2026-12-14",
      assets: {
        htmlHandling: "none",
        notFoundHandling: "none",
        runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*", "!/search.json", "!/photos/*", "!/favicon.ico", "!/apple-touch-icon.png", "!/icon-192.png", "!/icon-512.png", "!/og.png", "!/4d10a96fc02c9aaf3c730e583c838cdb.txt", "!/data/tractor-repair-prices.csv"],
      },
      env: {
        ASSETS: bindings.assets(),
        DB: bindings.d1({ name: "tractor-repair-cost", id: "3286ead3-31d9-4da1-8d03-fbbf59447a15" }),
        TRACTOR_REPAIR_ADMIN_TOKEN: bindings.secret(),
      },
    }),
  };
});
