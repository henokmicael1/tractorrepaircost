import { requireAdmin } from "@/lib/admin-auth";
import { sameOriginWrite } from "@/lib/guard";
import { invoiceArchive } from "@/lib/submissions";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!sameOriginWrite(request.headers)) return new Response("Forbidden", { status: 403 });
  const who = await requireAdmin(request);
  if (!who.ok) return new Response("This page is for the owner.", { status: 401, headers: { "cache-control": "private, no-store" } });
  const zip = await invoiceArchive();
  return new Response(Buffer.from(zip), {
    headers: {
      "content-type": "application/zip",
      "content-disposition": "attachment; filename=\"invoices.zip\"",
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
