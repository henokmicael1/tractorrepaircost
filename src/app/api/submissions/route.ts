import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { getIdentity } from "../../../../cursor/identity";
import { allowSubmission, clientIp, sameOriginWrite } from "@/lib/guard";
import { allowedInvoiceType, invoiceLimit, sniffImage } from "@/lib/images";
import { canonicalizeBrand, canonicalizeRepair, cleanModel, type Provider } from "@/lib/normalize";
import { plainText } from "@/lib/format";
import { insertSubmission, pendingCount, submissionsAreFull } from "@/lib/submissions";

export const runtime = "nodejs";

const providers = new Set<Provider>(["dealer", "independent", "diy"]);

export async function POST(request: Request) {
  if (!sameOriginWrite(request.headers)) redirect("/share?error=save");

  const form = await request.formData();
  const keep = preserved(form);
  if (plainText(String(form.get("company") ?? ""), 80) !== "") redirect("/share?sent=1");
  if (!allowSubmission(clientIp(request.headers))) redirect(back({ ...keep, error: "rate" }));

  const brandInput = String(form.get("brand") ?? "");
  const brand = canonicalizeBrand(brandInput === "other" ? String(form.get("brandOther") ?? "") : brandInput);
  if (!brand) redirect(back({ ...keep, error: "brand" }));

  const repairInput = String(form.get("repair") ?? "");
  const repair = canonicalizeRepair(repairInput === "other" ? String(form.get("repairOther") ?? "") : repairInput);
  if (!repair) redirect(back({ ...keep, error: "repair" }));

  const price = Math.round(Number(String(form.get("price") ?? "").replace(/[$,\s]/g, "")));
  if (!Number.isInteger(price) || price < 1 || price > 80000) redirect(back({ ...keep, error: "price" }));

  const yearRaw = plainText(String(form.get("year") ?? ""), 4);
  let year: number | null = null;
  if (yearRaw !== "") {
    const parsed = Number(yearRaw);
    const maxYear = new Date().getFullYear() + 1;
    if (!Number.isInteger(parsed) || parsed < 1980 || parsed > maxYear) redirect(back({ ...keep, error: "year" }));
    year = parsed;
  }

  const provider = String(form.get("provider") ?? "");
  if (!providers.has(provider as Provider)) redirect(back({ ...keep, error: "provider" }));

  const model = cleanModel(plainText(String(form.get("model") ?? ""), 32));
  const region = plainText(String(form.get("region") ?? ""), 40) || null;

  let invoiceMime: string | null = null;
  let invoiceBytes: Buffer | null = null;
  const file = form.get("invoice");
  if (file instanceof File && file.size > 0) {
    if (String(form.get("invoiceConsent") ?? "") !== "yes") redirect(back({ ...keep, error: "consent" }));
    if (file.size > invoiceLimit) redirect(back({ ...keep, error: "photo-big" }));
    const bytes = new Uint8Array(await file.arrayBuffer());
    const sniffed = sniffImage(bytes);
    if (sniffed === "heic") redirect(back({ ...keep, error: "photo-heic" }));
    if (!sniffed || !allowedInvoiceType(sniffed)) redirect(back({ ...keep, error: "photo" }));
    invoiceMime = sniffed;
    invoiceBytes = Buffer.from(bytes);
  }

  const identity = await getIdentity(request);
  const stage = identity.verified && identity.stage === "preview" ? "preview" : "production";

  try {
    if (submissionsAreFull(await pendingCount(stage))) {
      redirect(back({ ...keep, error: "busy" }));
    }
    await insertSubmission({
      id: randomUUID(),
      stage,
      brand: brand.name,
      brandSlug: brand.slug,
      model,
      repair: repair.name,
      repairSlug: repair.slug,
      price,
      year,
      provider: provider as Provider,
      region,
      invoiceMime,
      invoiceBytes,
    });
  } catch (error) {
    if (isNextRedirect(error)) throw error;
    console.error("submission could not be saved");
    if (process.env.NODE_ENV !== "production") console.error(error);
    redirect(back({ ...keep, error: "save" }));
  }

  redirect("/share?sent=1");
}

function isNextRedirect(error: unknown): boolean {
  return typeof error === "object" && error !== null && "digest" in error && String((error as { digest?: unknown }).digest).startsWith("NEXT_REDIRECT");
}

function preserved(form: FormData): Record<string, string> {
  const keys = ["brand", "brandOther", "repair", "repairOther", "model", "price", "year", "provider", "region"];
  const values: Record<string, string> = {};
  for (const key of keys) values[key] = plainText(String(form.get(key) ?? ""), 80);
  return values;
}

function back(params: Record<string, string>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  return `/share?${search.toString()}`;
}
