import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/config";
import { InvoiceFields } from "@/components/invoice-fields";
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
  return (
    <div className="mx-auto max-w-[640px]">
      <p className="text-[16px] font-semibold">Step {step} of 3</p>
      <div className="mt-2 h-2 bg-soil"><div className="h-2 bg-field" style={{ width: `${(Number(step) / 3) * 100}%` }} /></div>
      <p className="mt-4 text-[18px] leading-7">Takes about a minute. We don’t ask for your name, phone, or exact location. Every submission is checked by a person before it shows.</p>
      {params.error ? <p className="mt-4 text-red-text" role="alert">{formError(params.error)}</p> : null}
      {step === "1" ? <Step1 params={params} /> : null}
      {step === "2" ? <Step2 params={params} year={year} /> : null}
      {step === "3" ? <Step3 params={params} year={year} /> : null}
      <p className="mt-6 text-[16px]">A person will check it, usually within 2 days.</p>
      <p className="mt-2"><Link className="text-field underline" href="/privacy">Privacy</Link></p>
    </div>
  );
}

function Hidden({ params, names }: { params: Record<string, string | undefined>; names: string[] }) {
  return (
    <>
      {names.map((name) => <input key={name} type="hidden" name={name} value={params[name] ?? ""} />)}
    </>
  );
}

function Step1({ params }: { params: Record<string, string | undefined> }) {
  return (
    <form action="/add" method="get" className="mt-6 grid gap-4">
      <input type="hidden" name="step" value="2" />
      <h1 className="font-display text-[32px] font-bold">The repair</h1>
      <label className="grid gap-1 text-[16px] font-semibold">
        Repair
        <select name="repair" required defaultValue={params.repair ?? ""} className="h-14 rounded-xl border border-line bg-white px-3 text-[18px] font-normal">
          <option value="">Select a repair</option>
          {repairContent.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
        </select>
      </label>
      <fieldset>
        <legend className="text-[16px] font-semibold">What was done?</legend>
        <div className="mt-2 grid gap-2">
          <Choice name="covers" value="total" label="The whole job" checked={!params.covers || params.covers === "total"} />
          <Choice name="covers" value="parts" label="Parts only" checked={params.covers === "parts"} />
          <Choice name="covers" value="labor" label="Labor only" checked={params.covers === "labor"} />
        </div>
      </fieldset>
      <button className="min-h-[52px] rounded-xl bg-rust text-[18px] font-semibold text-white" type="submit">Next</button>
    </form>
  );
}

function Step2({ params, year }: { params: Record<string, string | undefined>; year: string }) {
  return (
    <form action="/add" method="get" className="mt-6 grid gap-4">
      <input type="hidden" name="step" value="3" />
      <Hidden params={params} names={["repair", "covers", "brand", "quote"]} />
      <h1 className="font-display text-[32px] font-bold">The price</h1>
      <label className="grid gap-1 text-[16px] font-semibold">
        Amount
        <input name="price" inputMode="decimal" required defaultValue={params.price ?? params.quote ?? ""} className="h-14 rounded-xl border border-line bg-white px-3 text-[18px]" />
      </label>
      <fieldset>
        <legend className="text-[16px] font-semibold">Is this…</legend>
        <div className="mt-2 grid gap-2">
          <Choice name="status" value="paid" label="What I paid" checked={params.status !== "quoted"} />
          <Choice name="status" value="quoted" label="A quote I got (haven’t paid)" checked={params.status === "quoted"} />
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-[16px] font-semibold">Who did the work? (optional)</legend>
        <div className="mt-2 grid gap-2">
          <Choice name="by" value="dealer" label="Dealer" checked={params.by === "dealer"} />
          <Choice name="by" value="independent" label="Independent shop" checked={params.by === "independent"} />
          <Choice name="by" value="diy" label="I did it myself" checked={params.by === "diy"} />
        </div>
      </fieldset>
      <label className="grid gap-1 text-[16px] font-semibold">
        When? (optional)
        <input name="year" inputMode="numeric" defaultValue={year} className="h-14 rounded-xl border border-line bg-white px-3 text-[18px]" />
      </label>
      <div className="flex gap-3">
        <Link href={`/add?step=1&repair=${params.repair ?? ""}&covers=${params.covers ?? "total"}`} className="inline-flex min-h-[52px] items-center text-field underline">Back</Link>
        <button className="min-h-[52px] flex-1 rounded-xl bg-rust text-[18px] font-semibold text-white" type="submit">Next</button>
      </div>
    </form>
  );
}

function Step3({ params, year }: { params: Record<string, string | undefined>; year: string }) {
  return (
    <form action="/api/submissions" method="post" encType="multipart/form-data" className="mt-6 grid gap-4">
      <input type="hidden" name="repair" value={params.repair ?? ""} />
      <input type="hidden" name="covers" value={params.covers ?? "total"} />
      <input type="hidden" name="price" value={params.price ?? ""} />
      <input type="hidden" name="status" value={params.status ?? "paid"} />
      <input type="hidden" name="by" value={params.by ?? ""} />
      <input type="hidden" name="year" value={params.year ?? year} />
      <h1 className="font-display text-[32px] font-bold">Your tractor (optional)</h1>
      <label className="grid gap-1 text-[16px] font-semibold">
        Brand
        <select name="brand" defaultValue={params.brand ?? ""} className="h-14 rounded-xl border border-line bg-white px-3 text-[18px] font-normal">
          <option value="">Select a brand</option>
          {brandContent.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-[16px] font-semibold">
        Model
        <input name="model" placeholder="L3901" className="h-14 rounded-xl border border-line bg-white px-3 text-[18px]" />
      </label>
      <label className="grid gap-1 text-[16px] font-semibold">
        State
        <select name="region" className="h-14 rounded-xl border border-line bg-white px-3 text-[18px] font-normal">
          <option value="">Select a state</option>
          {states.map((state) => <option key={state}>{state}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-[16px] font-semibold">
        Notes
        <textarea name="notes" maxLength={280} className="min-h-28 rounded-xl border border-line bg-white px-3 py-2 text-[18px]" />
        <span className="font-normal text-muted">Anything that explains the price, like new vs rebuilt parts.</span>
      </label>
      <div>
        <h2 className="font-display text-[22px] font-semibold">Add a photo of the invoice and earn a Verified badge (optional)</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-[16px] leading-6 text-muted">
          <li>A person checks that it matches your price.</li>
          <li>We never show your photo to anyone.</li>
          <li>Cover your name, address and phone before you take it.</li>
          <li>We delete the photo when the review is done. If it is still waiting after 30 days, we delete it then.</li>
        </ul>
      </div>
      <InvoiceFields />
      <p className="sr-only">{site.name}</p>
      <button className="min-h-[52px] rounded-xl bg-rust text-[18px] font-semibold text-white" type="submit">Send my price</button>
    </form>
  );
}

function Choice({ name, value, label, checked }: { name: string; value: string; label: string; checked: boolean }) {
  return (
    <label className="flex min-h-14 items-center gap-3 rounded-xl border border-line bg-white px-3">
      <input type="radio" name={name} value={value} defaultChecked={checked} />
      {label}
    </label>
  );
}
