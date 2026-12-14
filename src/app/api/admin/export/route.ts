import { requireAdmin } from "@/lib/admin-auth";
import { sameOriginWrite } from "@/lib/guard";
import { submissionCsv } from "@/lib/submissions";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!sameOriginWrite(request.headers)) return new Response("Forbidden", { status: 403 });
  const who = await requireAdmin(request);
  if (!who.ok) return new Response("This page is for the owner.", { status: 401, headers: { "cache-control": "private, no-store" } });
  const csv = await submissionCsv();
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": "attachment; filename=\"submissions.csv\"",
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
