import { allowCount, bumpCount, isCountEvent, isCountSource, shouldSkipCount } from "@/lib/counts";

const done = () => new Response(null, { status: 204, headers: { "cache-control": "no-store" } });

/** Tiny first-party counter. Always answers 204 so the browser never retries; bad or bot traffic is simply not counted. */
export async function POST(request: Request): Promise<Response> {
  try {
    if (shouldSkipCount(request.headers)) return done();
    const site = request.headers.get("sec-fetch-site");
    if (site && site !== "same-origin") return done();
    const length = Number(request.headers.get("content-length") ?? "0");
    if (length > 300) return done();
    const text = (await request.text()).slice(0, 300);
    let body: { e?: unknown; s?: unknown };
    try {
      body = JSON.parse(text) as { e?: unknown; s?: unknown };
    } catch {
      return done();
    }
    if (!isCountEvent(body.e) || !isCountSource(body.s)) return done();
    if (!allowCount()) return done();
    await bumpCount(body.e, body.s);
  } catch {
    // Counting must never break the site.
  }
  return done();
}
