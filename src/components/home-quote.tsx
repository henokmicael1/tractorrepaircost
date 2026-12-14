"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select";

export function HomeQuote({ repairs, brands }: { repairs: { value: string; label: string }[]; brands: { value: string; label: string }[] }) {
  const [repair, setRepair] = useState("");
  const [brand, setBrand] = useState("any");
  const [error, setError] = useState("");
  return (
    <form action="/check" noValidate className="grid max-w-[640px] gap-3 rounded-[6px] border border-n-200 bg-white p-5 text-n-900" onSubmit={(event) => {
      const field = event.currentTarget.elements.namedItem("quote") as HTMLInputElement | null;
      const amount = field?.value ?? "";
      if (field) field.value = field.value.replace(/,/g, "");
      if (!repair || !amount.trim()) {
        event.preventDefault();
        setError("Enter the amount on the quote, like 3,200.");
        field?.focus();
      }
    }}>
      <SelectField id="home-repair" name="repair" label="Repair" value={repair} onValueChange={setRepair} placeholder="Pick a repair" options={repairs} />
      <SelectField id="home-brand" name="brand" label="Brand" value={brand} onValueChange={setBrand} placeholder="Any brand" options={[{ value: "any", label: "Any brand" }, ...brands]} />
      <label className="grid gap-1.5 text-[15px] font-medium">Amount
        <span className="flex h-12 items-center rounded-[4px] border border-n-300 px-3 focus-within:ring-2 focus-within:ring-brand-700 focus-within:ring-offset-2">
          <span className="text-n-600" aria-hidden>$</span>
          <input name="quote" inputMode="decimal" placeholder="3,200" aria-describedby={error ? "home-quote-error" : undefined} onBlur={(event) => { const digits = event.target.value.replace(/[^\d.]/g, ""); const amount = Number(digits); if (digits && Number.isFinite(amount)) event.target.value = Math.round(amount).toLocaleString("en-US"); }} className="h-full w-full bg-transparent px-2 text-[16px] outline-none placeholder:text-n-500" />
        </span>
      </label>
      {error ? <p id="home-quote-error" className="text-[14px] text-signal-600" role="alert">{error}</p> : null}
      <Button type="submit">Check quote</Button>
    </form>
  );
}
