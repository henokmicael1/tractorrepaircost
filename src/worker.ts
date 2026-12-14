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

type D1Like = { prepare(query: string): { bind(...values: unknown[]): { first<T = unknown>(): Promise<T | null>; run(): Promise<unknown> } } };

const FRESH_SECONDS = 300;
// Pages only change when the build changes (the cache key holds the build id) or an owner price is approved.
// A long stale window means a crawler that comes back days later still gets a cached page instantly while a fresh copy
// is built in the background, instead of paying for a cold render that can run over the free CPU limit.
const STALE_SECONDS = 604_800;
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

const botPattern = /bot|crawl|spider|headless|playwright|curl|python|lighthouse/i;

/**
 * Logs a missing page, but only for a real 404 response to a person: not a bot, not a test run,
 * not a file probe like /wp-login.php. One row per path per hour and 20 rows an hour at most.
 */
async function logNotFound(request: Request, env: Env): Promise<void> {
  try {
    const db = (env as { DB?: D1Like } | null)?.DB;
    if (!db || request.method !== "GET") return;
    if (request.headers.get("x-trc-test") === "1") return;
    const agent = (request.headers.get("user-agent") ?? "").replace(/cubot/gi, "");
    if (botPattern.test(agent)) return;
    const cf = (request as { cf?: { botManagement?: { verifiedBot?: boolean }; verifiedBotCategory?: string } }).cf;
    if (cf?.botManagement?.verifiedBot || cf?.verifiedBotCategory) return;
    const path = new URL(request.url).pathname.slice(0, 120);
    if (/\.[a-z0-9]{1,5}$/i.test(path) || path.startsWith("/_next") || path.startsWith("/api/") || path.startsWith("/wp-")) return;
    const same = await db.prepare("select count(*) as n from events where name = 'not_found' and query = ?1 and created_at > datetime('now', '-1 hour')").bind(path).first<{ n: number }>();
    if (Number(same?.n ?? 0) > 0) return;
    const all = await db.prepare("select count(*) as n from events where name = 'not_found' and created_at > datetime('now', '-1 hour')").bind().first<{ n: number }>();
    if (Number(all?.n ?? 0) >= 20) return;
    await db.prepare("insert into events (name, query) values ('not_found', ?1)").bind(path).run();
  } catch {
    // Logging must never break a page.
  }
}

async function render(request: Request, env: Env, ctx: Ctx): Promise<Response> {
  const response = await app(request, env, ctx);
  if (response.status === 404) ctx.waitUntil(logNotFound(request, env));
  return response;
}

export default {
  async fetch(request: Request, env: Env, ctx: Ctx): Promise<Response> {
    if (!cacheableDocument(request)) return render(request, env, ctx);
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
        return stamp(await render(request, env, ctx), "BYPASS");
      }
    }
    return fill(request, env, ctx, store, key);
  },
};

async function fill(request: Request, env: Env, ctx: Ctx, store: CacheStore | null, key: Request): Promise<Response> {
  const response = await render(request, env, ctx);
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
