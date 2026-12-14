import { requireAdmin } from "@/lib/admin-auth";
import { sameOriginWrite } from "@/lib/guard";
import { purgeTestRows } from "@/lib/submissions";

export const runtime = "nodejs";

/** Deletes submissions made by test runs (tagged with the x-trc-test header) and recent rate-limit rows. Admin only. */
export async function POST(request: Request) {
  if (!sameOriginWrite(request.headers)) return new Response("Forbidden", { status: 403 });
  const who = await requireAdmin(request);
  if (!who.ok) return new Response("Unauthorized", { status: 401 });
  const removed = await purgeTestRows();
  return Response.json(removed);
}
