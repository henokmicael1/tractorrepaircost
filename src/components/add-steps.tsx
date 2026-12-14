"use client";

import Link from "next/link";
import { useState } from "react";
import { InvoiceFields } from "@/components/invoice-fields";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/choice";
import { SelectField } from "@/components/ui/select";

export function AddStep1({
  repairs,
  initial,
}: {
  repairs: { value: string; label: string }[];
  initial: { repair?: string; covers?: string };
}) {
  const [repair, setRepair] = useState(initial.repair ?? "");
  const [covers, setCovers] = useState(initial.covers || "total");
  return (
    <form action="/add" method="get" className="mt-6 grid gap-4">
      <input type="hidden" name="step" value="2" />
      <h2 className="font-display text-[22px] font-bold">The repair</h2>
      <SelectField id="repair" name="repair" label="Repair" value={repair} onValueChange={setRepair} placeholder="Select a repair" options={repairs} />
      <Segmented name="covers" label="What was done?" value={covers} onValueChange={setCovers} options={[{ value: "total", label: "The whole job" }, { value: "parts", label: "Parts only" }, { value: "labor", label: "Labor only" }]} />
      <div className="flex justify-end"><Button type="submit" className="w-full sm:w-auto">Next</Button></div>
    </form>
  );
}

export function AddStep2({
  initial,
  year,
}: {
  initial: Record<string, string | undefined>;
  year: string;
}) {
  const [status, setStatus] = useState(initial.status === "quoted" ? "quoted" : "paid");
  const [by, setBy] = useState(initial.by || "dealer");
  return (
    <form action="/add" method="get" className="mt-6 grid gap-4">
      <input type="hidden" name="step" value="3" />
      <input type="hidden" name="repair" value={initial.repair ?? ""} />
      <input type="hidden" name="covers" value={initial.covers ?? "total"} />
      <input type="hidden" name="brand" value={initial.brand ?? ""} />
      <input type="hidden" name="quote" value={initial.quote ?? ""} />
      <h2 className="font-display text-[22px] font-bold">The price</h2>
      <label className="grid gap-1.5 text-[15px] font-medium">Amount
        <input name="price" inputMode="decimal" required defaultValue={initial.price ?? initial.quote ?? ""} className="h-12 rounded-[4px] border border-n-300 px-3 text-[16px]" />
      </label>
      <Segmented name="status" label="Is this…" value={status} onValueChange={setStatus} options={[{ value: "paid", label: "What I paid" }, { value: "quoted", label: "A quote" }]} />
      <Segmented name="by" label="Who did the work?" value={by} onValueChange={setBy} options={[{ value: "dealer", label: "Dealer" }, { value: "independent", label: "Independent" }, { value: "diy", label: "I did it" }]} />
      <label className="grid gap-1.5 text-[15px] font-medium">When? (optional)
        <input name="year" inputMode="numeric" defaultValue={initial.year || year} className="h-12 rounded-[4px] border border-n-300 px-3 text-[16px]" />
      </label>
      <div className="flex items-center justify-end gap-3">
        <Link href={`/add?step=1&repair=${initial.repair ?? ""}&covers=${initial.covers ?? "total"}`} className="inline-flex h-12 items-center text-[15px] font-semibold text-brand-700 underline">Back</Link>
        <Button type="submit" className="w-full sm:w-auto">Next</Button>
      </div>
    </form>
  );
}

export function AddStep3({
  brands,
  states,
  initial,
  year,
}: {
  brands: { value: string; label: string }[];
  states: string[];
  initial: Record<string, string | undefined>;
  year: string;
}) {
  const [brand, setBrand] = useState(initial.brand ?? "");
  const [region, setRegion] = useState(initial.region ?? "");
  return (
    <form action="/api/submissions" method="post" encType="multipart/form-data" className="mt-6 grid gap-4">
      <input type="hidden" name="repair" value={initial.repair ?? ""} />
      <input type="hidden" name="covers" value={initial.covers ?? "total"} />
      <input type="hidden" name="price" value={initial.price ?? ""} />
      <input type="hidden" name="status" value={initial.status ?? "paid"} />
      <input type="hidden" name="by" value={initial.by ?? ""} />
      <input type="hidden" name="year" value={initial.year ?? year} />
      <h2 className="font-display text-[22px] font-bold">Review</h2>
      <SelectField id="brand" name="brand" label="Brand" value={brand} onValueChange={setBrand} placeholder="Select a brand" options={brands} />
      <label className="grid gap-1.5 text-[15px] font-medium">Model
        <input name="model" placeholder="L3901" className="h-12 rounded-[4px] border border-n-300 px-3 text-[16px]" />
      </label>
      <SelectField id="region" name="region" label="State" value={region} onValueChange={setRegion} placeholder="Select a state" options={states.map((state) => ({ value: state, label: state }))} />
      <label className="grid gap-1.5 text-[15px] font-medium">Notes
        <textarea name="notes" maxLength={280} className="min-h-28 rounded-[4px] border border-n-300 px-3 py-2 text-[16px]" />
      </label>
      <InvoiceFields />
      <div className="flex justify-end"><Button type="submit" className="w-full sm:w-auto">Send my price</Button></div>
    </form>
  );
}
