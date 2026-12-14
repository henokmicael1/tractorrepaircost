import { recordEvent } from "@/lib/events";

const slug = /^[a-z0-9-]{0,80}$/;

export async function POST(request: Request): Promise<Response> {
  let body: { name?: string; repair?: string; brand?: string };
  try {
    body = (await request.json()) as { name?: string; repair?: string; brand?: string };
  } catch {
    return new Response(null, { status: 400 });
  }
  if (body.name !== "share") return new Response(null, { status: 400 });
  const repair = body.repair ?? "";
  const brand = body.brand ?? "";
  if (!slug.test(repair) || !slug.test(brand)) return new Response(null, { status: 400 });
  await recordEvent({ name: "share", repair: repair || null, brand: brand || null });
  return new Response(null, { status: 204 });
}
