import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { moderator, sameOriginWrite } from "@/lib/guard";
import { decideSubmission } from "@/lib/submissions";

export const runtime = "nodejs";

const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  if (!sameOriginWrite(request.headers)) return new Response("Forbidden", { status: 403 });
  const who = await moderator(request);
  if (!who.ok) redirect("/admin?denied=1");

  const form = await request.formData();
  const id = String(form.get("id") ?? "");
  const decision = String(form.get("decision") ?? "");
  if (!idPattern.test(id) || (decision !== "approved" && decision !== "rejected")) redirect("/admin");

  const updated = await decideSubmission(id, decision, who.stage);
  if (updated) {
    revalidatePath("/");
    revalidatePath("/check");
    revalidatePath("/share");
    revalidatePath("/admin");
    revalidatePath(`/${updated.brandSlug}/${updated.repairSlug}`);
  }
  redirect("/admin");
}
