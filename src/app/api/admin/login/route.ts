import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminCookie, adminToken, startAdminSession, tokenMatches } from "@/lib/admin-auth";
import { primeWorker } from "@/lib/db";
import { allowLogin, sameOriginWrite } from "@/lib/guard";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!sameOriginWrite(request.headers)) return new Response("Forbidden", { status: 403 });
  if (!(await allowLogin(request.headers))) redirect("/admin?error=rate");

  await primeWorker();
  const expected = adminToken();
  if (expected === "") redirect("/admin?error=setup");

  const form = await request.formData();
  const provided = String(form.get("token") ?? "");
  if (!tokenMatches(provided, expected)) redirect("/admin?error=token");

  const id = await startAdminSession();
  const jar = await cookies();
  jar.set(adminCookie.name, id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: adminCookie.maxAge,
    secure: new URL(request.url).protocol === "https:",
  });
  redirect("/admin");
}
