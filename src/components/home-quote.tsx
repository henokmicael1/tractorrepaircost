"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select";

export function HomeQuote({ repairs, brands }: { repairs: { value: string; label: string }[]; brands: { value: string; label: string }[] }) {
  const [repair, setRepair] = useState("");
  const [brand, setBrand] = useState("any");
  return (
    <form action="/check" className="grid gap-3 rounded-[6px] border border-n-200 bg-white p-5 text-n-900">
      <SelectField name="brand" label="Brand" value={brand} onValueChange={setBrand} placeholder="Any brand" options={[{ value: "any", label: "Any brand" }, ...brands]} />
      <SelectField name="repair" label="Repair" value={repair} onValueChange={setRepair} placeholder="Pick a repair" options={repairs} />
      <label className="grid gap-1.5 text-[15px] font-medium">Amount
        <input name="quote" inputMode="decimal" required placeholder="3200" className="h-12 rounded-[4px] border border-n-300 px-3 text-[16px]" />
      </label>
      <Button type="submit">Check quote</Button>
    </form>
  );
}
