import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  accountId: "e7579b6e7e056390c77212cae0da9e29",
  worker: defineWorker({
    name: "tractor-repair-cost",
    entrypoint: "./src/worker.ts",
    compatibilityDate: "2026-12-14",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*", "!/search.json", "!/photos/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      DB: bindings.d1({ name: "tractor-repair-cost", id: "3286ead3-31d9-4da1-8d03-fbbf59447a15" }),
      TRACTOR_REPAIR_ADMIN_TOKEN: bindings.secret(),
      CF_BEACON_TOKEN: bindings.secret(),
    },
  }),
});
