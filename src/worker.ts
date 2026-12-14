import vinext from "vinext/server/fetch-handler";

type Env = unknown;
type Ctx = { waitUntil(promise: Promise<unknown>): void };
type Render = (request: Request, env: Env, ctx: Ctx) => Promise<Response>;
type CacheStore = {
  default: {
    match(request: Request): Promise<Response | undefined>;
    put(request: Request, response: Response): Promise<void>;
  };
};

const FRESH_SECONDS = 300;
const STALE_SECONDS = 86_400;
const STORED_SECONDS = FRESH_SECONDS + STALE_SECONDS;

const app: Render = typeof vinext === "function" ? vinext : (vinext as { fetch: Render }).fetch;

function cacheStore(): CacheStore | null {
  return (globalThis as { caches?: CacheStore }).caches ?? null;
}

function cacheableDocument(request: Request): boolean {
  if (request.method !== "GET") return false;
  if (request.headers.get("RSC") === "1") return false;
  if (request.headers.has("Next-Router-Prefetch") || request.headers.has("Next-Action")) return false;
  const path = new URL(request.url).pathname;
  if (path.startsWith("/_next") || path.startsWith("/admin") || path.startsWith("/api") || path === "/add" || path.startsWith("/add/")) return false;
  return true;
}

declare const __TRC_BUILD__: string;
const BUILD = typeof __TRC_BUILD__ === "string" ? __TRC_BUILD__ : "dev";

/** Keyed by build id so HTML cached by a previous deploy (which may link deleted CSS) is never served. */
function cacheKey(request: Request): Request {
  const url = new URL(request.url);
  return new Request(url.origin + "/__trc_build/" + BUILD + url.pathname + url.search, { method: "GET" });
}

function clientCacheControl(): string {
  return `public, max-age=0, s-maxage=${FRESH_SECONDS}, stale-while-revalidate=${STALE_SECONDS}`;
}

export default {
  async fetch(request: Request, env: Env, ctx: Ctx): Promise<Response> {
    if (!cacheableDocument(request)) return app(request, env, ctx);
    const store = cacheStore();
    const key = cacheKey(request);
    if (store) {
      try {
        const hit = await store.default.match(key);
        if (hit) {
          const age = Number(hit.headers.get("age") ?? "0");
          const headers = new Headers(hit.headers);
          headers.set("Cache-Control", clientCacheControl());
          headers.set("x-trc-cache", age > FRESH_SECONDS ? "STALE" : "HIT");
          if (age > FRESH_SECONDS) ctx.waitUntil(fill(request, env, ctx, store, key));
          return new Response(hit.body, { status: hit.status, headers });
        }
      } catch {
        return stamp(await app(request, env, ctx), "BYPASS");
      }
    }
    return fill(request, env, ctx, store, key);
  },
};

async function fill(request: Request, env: Env, ctx: Ctx, store: CacheStore | null, key: Request): Promise<Response> {
  const response = await app(request, env, ctx);
  if (!store || response.status !== 200 || response.headers.has("set-cookie")) return stamp(response, "BYPASS");
  const body = await response.arrayBuffer();
  const stored = new Headers(response.headers);
  stored.set("Cache-Control", `public, s-maxage=${STORED_SECONDS}`);
  stored.delete("set-cookie");
  ctx.waitUntil(store.default.put(key, new Response(body, { status: 200, headers: stored })).catch(() => undefined));
  const headers = new Headers(stored);
  headers.set("Cache-Control", clientCacheControl());
  headers.set("x-trc-cache", "MISS");
  return new Response(body, { status: 200, headers });
}

function stamp(response: Response, value: string): Response {
  const headers = new Headers(response.headers);
  headers.set("x-trc-cache", value);
  return new Response(response.body, { status: response.status, headers });
}
