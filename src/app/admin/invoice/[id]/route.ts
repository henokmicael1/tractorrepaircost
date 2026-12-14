import { requireAdmin } from "@/lib/admin-auth";
import { allowedInvoiceType } from "@/lib/images";
import { invoiceFor } from "@/lib/submissions";

export const runtime = "nodejs";

const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const who = await requireAdmin(request);
  if (!who.ok) return new Response("This page is for the owner.", { status: 401, headers: { "cache-control": "private, no-store" } });
  const { id } = await params;
  if (!idPattern.test(id)) return new Response("Not found", { status: 404 });
  const invoice = await invoiceFor(id, "production");
  if (!invoice || !allowedInvoiceType(invoice.mime)) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(invoice.bytes), {
    headers: {
      "content-type": invoice.mime,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "content-disposition": "inline; filename=\"invoice\"",
    },
  });
}
