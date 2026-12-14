import { adminToken, requireAdmin, tokenMatches } from "@/lib/admin-auth";
import { readCounts } from "@/lib/counts";
import { primeWorker } from "@/lib/db";

export const runtime = "nodejs";

/** Admin only: the admin session cookie, or "Authorization: Bearer <admin token>" for scripts. */
export async function GET(request: Request) {
  const headers = { "cache-control": "private, no-store" };
  await primeWorker();
  const expected = adminToken();
  const bearer = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  const byToken = expected !== "" && bearer !== "" && tokenMatches(bearer, expected);
  if (!byToken && !(await requireAdmin(request)).ok) return new Response("This page is for the owner.", { status: 401, headers });
  const days = Number(new URL(request.url).searchParams.get("days") ?? "7");
  const rows = await readCounts(days);
  return Response.json({ days: "UTC", rows }, { headers });
}
