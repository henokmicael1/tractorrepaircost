"use client";

import { useState } from "react";
import { Accordion, AccordionItem } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/choice";
import { SelectField } from "@/components/ui/select";

export function QuoteForm({
  repairs,
  brands,
  initial,
}: {
  repairs: { value: string; label: string }[];
  brands: { value: string; label: string }[];
  initial: { repair?: string; brand?: string; quote?: string; covers?: string; by?: string };
}) {
  const [repair, setRepair] = useState(initial.repair ?? "");
  const [brand, setBrand] = useState(initial.brand ?? "");
  const [covers, setCovers] = useState(initial.covers || "total");
  const [by, setBy] = useState(initial.by || "unsure");
  const [error, setError] = useState("");
  return (
    <form action="/check" method="get" noValidate className="mt-4 grid max-w-[640px] gap-4" onSubmit={(event) => {
      const amount = (event.currentTarget.elements.namedItem("quote") as HTMLInputElement | null)?.value ?? "";
      const field = event.currentTarget.elements.namedItem("quote") as HTMLInputElement | null;
      if (field) field.value = field.value.replace(/,/g, "");
      if (!repair || !amount.trim()) {
        event.preventDefault();
        setError("Enter the amount on the quote, like 3,200.");
        field?.focus();
      }
    }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField id="quote-repair" name="repair" label="Repair" value={repair} onValueChange={setRepair} placeholder="Pick a repair" options={repairs} />
        <SelectField id="quote-brand" name="brand" label="Brand" value={brand} onValueChange={setBrand} placeholder="Any brand" options={[{ value: "any", label: "Any brand" }, ...brands]} />
      </div>
      <label className="grid gap-1.5 text-[15px] font-medium">
        Amount on the quote
        <span className="flex h-14 items-center rounded-[4px] border border-n-300 bg-white px-3 focus-within:ring-2 focus-within:ring-brand-700 focus-within:ring-offset-2 sm:h-12">
          <span className="text-n-600" aria-hidden>$</span>
          <input name="quote" inputMode="decimal" defaultValue={initial.quote ?? ""} placeholder="3,200" aria-describedby={error ? "quote-error" : undefined} onBlur={(event) => { event.target.value = withCommas(event.target.value); }} className="h-full w-full bg-transparent px-2 text-[16px] outline-none placeholder:text-n-500" />
        </span>
      </label>
      {error ? <p id="quote-error" className="text-[14px] text-signal-600" role="alert">{error}</p> : null}
      <Segmented
        name="covers"
        label="Quote covers"
        value={covers}
        onValueChange={setCovers}
        options={[{ value: "total", label: "Whole job" }, { value: "parts", label: "Parts only" }, { value: "labor", label: "Labor only" }]}
      />
      <Accordion>
        <AccordionItem value="who" title="Who gave the quote?">
          <Segmented name="by" label="Shop" value={by} onValueChange={setBy} options={[{ value: "unsure", label: "Not sure" }, { value: "dealer", label: "Dealer" }, { value: "independent", label: "Independent" }]} />
        </AccordionItem>
      </Accordion>
      <Button type="submit" className="h-12 w-full">Check this quote</Button>
      <p className="text-[14px] text-n-600">We don’t ask for your name, phone, or location.</p>
    </form>
  );
}

function withCommas(value: string): string {
  const digits = value.replace(/[^\d.]/g, "");
  const amount = Number(digits);
  if (!digits || !Number.isFinite(amount)) return value;
  return Math.round(amount).toLocaleString("en-US");
}
