import { recordEvent } from "@/lib/events";

const slug = /^[a-z0-9-]{0,80}$/;
const pagePath = /^\/[a-z0-9/_-]{0,100}$/;

export async function POST(request: Request): Promise<Response> {
  let body: { name?: string; repair?: string; brand?: string; page?: string; answer?: string };
  try {
    body = (await request.json()) as { name?: string; repair?: string; brand?: string; page?: string; answer?: string };
  } catch {
    return new Response(null, { status: 400 });
  }
  if (body.name === "share") {
    const repair = body.repair ?? "";
    const brand = body.brand ?? "";
    if (!slug.test(repair) || !slug.test(brand)) return new Response(null, { status: 400 });
    await recordEvent({ name: "share", repair: repair || null, brand: brand || null });
    return new Response(null, { status: 204 });
  }
  if (body.name === "feedback") {
    const page = (body.page ?? "").split("?")[0] ?? "";
    const answer = body.answer === "yes" || body.answer === "no" ? body.answer : "";
    const repair = body.repair ?? "";
    const brand = body.brand ?? "";
    if (!pagePath.test(page) || !answer || !slug.test(repair) || !slug.test(brand)) return new Response(null, { status: 400 });
    await recordEvent({ name: "feedback", query: page, bucket: answer, repair: repair || null, brand: brand || null });
    return new Response(null, { status: 204 });
  }
  return new Response(null, { status: 400 });
}
