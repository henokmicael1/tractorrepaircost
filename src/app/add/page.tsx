import type { Metadata } from "next";
import Link from "next/link";
import { AddStep1, AddStep2, AddStep3 } from "@/components/add-steps";
import { brandContent } from "../../../content/brands";
import { repairContent } from "../../../content/repairs";
import { recordEvent } from "@/lib/events";

export const metadata: Metadata = {
  title: "Add what you paid",
  robots: { index: false, follow: false },
};

const states = ["Alabama","Alaska","Arizona","Arkansas","California","Colorado","Florida","Georgia","Iowa","Kansas","Kentucky","Michigan","Minnesota","Mississippi","Missouri","Nebraska","New York","North Carolina","Ohio","Oklahoma","Oregon","Pennsylvania","Tennessee","Texas","Virginia","Washington","Wisconsin"];

function formError(code: string): string {
  if (code === "amount" || code === "price") return "Enter the amount on your quote, like 3200.";
  if (code === "photo-big") return "That photo is over 4 MB. Try a smaller one.";
  if (code === "photo-day") return "We have taken enough invoice photos today. Send the price without a photo, or try again tomorrow.";
  if (code === "photo") return "Use a JPG, PNG, WEBP, GIF, or HEIC photo.";
  if (code === "consent") return "Check the box to confirm the invoice is yours.";
  if (code === "rate") return "Please wait a little while, then try again.";
  if (code === "year") return "Check the year, then try again.";
  if (code === "save" || code === "busy") return "That price could not be saved. Please try again.";
  return "Pick a repair from the list.";
}

export default async function AddPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const step = params.step === "2" || params.step === "3" ? params.step : "1";
  if (step === "1") await recordEvent({ name: "add_started" });
  const year = params.year || String(new Date().getFullYear());
  const steps = ["Repair", "Details", "Review"];
  return (
    <div className="shell mx-auto max-w-[640px]">
      <h1 className="font-display text-[28px] leading-[34px] font-extrabold text-ink min-[640px]:text-[36px]">Add what you paid</h1>
      <p className="mt-3 text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">Step {step} of 3 · {steps[Number(step) - 1]}</p>
      <div className="mt-2 h-1 bg-n-200"><div className="h-1 bg-brand-700" style={{ width: `${(Number(step) / 3) * 100}%` }} /></div>
      <p className="mt-4 text-[16px] leading-6">Takes about a minute. We don’t ask for your name, phone, or exact location. Every submission is checked by a person before it shows.</p>
      {params.error ? <p className="mt-4 text-[14px] text-signal-600" role="alert">{formError(params.error)}</p> : null}
      {step === "1" ? <AddStep1 repairs={repairContent.map((item) => ({ value: item.slug, label: item.name }))} initial={params} /> : null}
      {step === "2" ? <AddStep2 initial={params} year={year} /> : null}
      {step === "3" ? <AddStep3 brands={brandContent.map((item) => ({ value: item.slug, label: item.name }))} states={states} initial={params} year={year} /> : null}
      <p className="mt-6 text-[14px] text-n-600">A person will check it, usually within 2 days. <Link className="font-semibold text-brand-700 underline" href="/privacy">Privacy</Link></p>
    </div>
  );
}
