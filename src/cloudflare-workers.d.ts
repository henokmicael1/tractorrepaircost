declare module "cloudflare:workers" {
  export const env: {
    DB?: {
      prepare: (query: string) => { bind: (...values: unknown[]) => { all: () => Promise<{ results?: Record<string, unknown>[] }>; run: () => Promise<unknown> } };
      exec: (query: string) => Promise<unknown>;
    };
    TRACTOR_REPAIR_ADMIN_TOKEN?: string;
    CF_BEACON_TOKEN?: string;
  };
}
