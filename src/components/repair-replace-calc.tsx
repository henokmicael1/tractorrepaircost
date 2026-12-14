"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select";
import { sendCount } from "@/components/action-counts";
import { judge, parseAmount, type CalcResult, type RepairStat } from "@/lib/replace";

export type CalcData = {
  repairs: RepairStat[];
  brands: { slug: string; name: string }[];
  brandStats: Record<string, RepairStat>;
};

function MoneyField({ id, label, hint, value, onChange }: { id: string; label: string; hint?: string; value: string; onChange: (value: string) => void }) {
  return (
    <label htmlFor={id} className="grid min-w-0 content-start gap-1.5 text-[15px] font-medium">
      {label}
      <span className="flex h-12 w-full min-w-0 items-center rounded-[4px] border border-n-300 bg-white px-3 focus-within:ring-2 focus-within:ring-brand-700 focus-within:ring-offset-2">
        <span className="text-n-600" aria-hidden>$</span>
        <input id={id} inputMode="decimal" autoComplete="off" size={1} className="h-full w-full min-w-0 flex-1 bg-transparent pl-1 text-[16px] outline-none" value={value} onChange={(event) => onChange(event.target.value)} />
      </span>
      {hint ? <span className="text-[13px] font-normal text-n-600">{hint}</span> : null}
    </label>
  );
}

function PlainField({ id, label, hint, value, onChange }: { id: string; label: string; hint?: string; value: string; onChange: (value: string) => void }) {
  return (
    <label htmlFor={id} className="grid min-w-0 content-start gap-1.5 text-[15px] font-medium">
      {label}
      <input id={id} inputMode="numeric" autoComplete="off" size={1} className="h-12 w-full min-w-0 rounded-[4px] border border-n-300 bg-white px-3 text-[16px] outline-none focus:ring-2 focus:ring-brand-700 focus:ring-offset-2" value={value} onChange={(event) => onChange(event.target.value)} />
      {hint ? <span className="text-[13px] font-normal text-n-600">{hint}</span> : null}
    </label>
  );
}

const tone: Record<CalcResult["verdict"], string> = {
  repair: "border-brand-600 bg-brand-50",
  close: "border-[#c98a00] bg-amber-tint",
  "price-replace": "border-signal-600 bg-[#fbeceb]",
  over: "border-signal-600 bg-[#fbeceb]",
};

export function RepairReplaceCalc({ data }: { data: CalcData }) {
  const [brand, setBrand] = useState("");
  const [repair, setRepair] = useState("");
  const [age, setAge] = useState("");
  const [hours, setHours] = useState("");
  const [value, setValue] = useState("");
  const [quote, setQuote] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<CalcResult | null>(null);
  const counted = useRef(false);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const b = params.get("brand") ?? "";
    const r = params.get("repair") ?? "";
    const q = params.get("quote") ?? "";
    if (data.brands.some((item) => item.slug === b)) setBrand(b);
    if (data.repairs.some((item) => item.slug === r)) setRepair(r);
    if (parseAmount(q)) setQuote(q);
  }, [data]);

  function run(event: React.FormEvent) {
    event.preventDefault();
    const worth = parseAmount(value);
    const cost = parseAmount(quote);
    if (!cost || !worth) {
      setError(!cost ? "Enter the amount on the repair quote, like 4,500." : "Enter a rough value for the tractor today, like 18,000.");
      setResult(null);
      return;
    }
    setError("");
    const brandStat = brand && repair ? data.brandStats[brand + "/" + repair] : undefined;
    const stat = brandStat ?? (repair ? data.repairs.find((item) => item.slug === repair) ?? null : null);
    const brandName = brandStat ? data.brands.find((item) => item.slug === brand)?.name ?? null : null;
    const ageNumber = age.trim() ? Number(age.replace(/[^\d.]/g, "")) : null;
    const hoursNumber = hours.trim() ? Number(hours.replace(/[^\d.]/g, "")) : null;
    const next = judge({ value: worth, quote: cost, yearOrAge: ageNumber, hours: hoursNumber, stat, scope: brandName, nowYear: new Date().getFullYear() });
    setResult(next);
    if (!counted.current) {
      counted.current = true;
      sendCount("calc_used");
    }
    requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  }

  return (
    <section className="rounded-[8px] bg-white p-4 text-n-900 sm:p-5" aria-label="Repair or replace calculator">
      <h2 className="text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">Your tractor and the quote</h2>
      <form className="mt-3 grid gap-4" noValidate onSubmit={run} data-testid="calc-form">
        <div className="grid gap-4 sm:grid-cols-2">
          <MoneyField id="calc-quote" label="Repair quote" value={quote} onChange={setQuote} />
          <MoneyField id="calc-value" label="Tractor's value today" hint="A rough guess is fine." value={value} onChange={setValue} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField id="calc-repair" name="repair" label="Repair (optional)" value={repair} onValueChange={setRepair} placeholder="Pick a repair" options={data.repairs.map((item) => ({ value: item.slug, label: item.label }))} />
          <SelectField id="calc-brand" name="brand" label="Brand (optional)" value={brand} onValueChange={setBrand} placeholder="Any brand" options={data.brands.map((item) => ({ value: item.slug, label: item.name }))} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <PlainField id="calc-age" label="Year built or age (optional)" hint="Like 2008, or 18." value={age} onChange={setAge} />
          <PlainField id="calc-hours" label="Hours (optional)" value={hours} onChange={setHours} />
        </div>
        {error ? <p className="text-[14px] text-signal-600" role="alert">{error}</p> : null}
        <Button type="submit" className="h-12 w-full">Show my answer</Button>
      </form>
      <div ref={resultRef} aria-live="polite">
        {result ? (
          <div className={"mt-5 rounded-[6px] border-l-4 p-4 " + tone[result.verdict]} data-testid="calc-result" data-verdict={result.verdict}>
            <p className="text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">Repair is {result.shareText} of the tractor's value</p>
            <p className="mt-1 font-display text-[22px] leading-7 font-bold">{result.headline}</p>
            <h3 className="mt-3 text-[15px] font-semibold">Why</h3>
            <ul className="mt-1 list-disc space-y-2 pl-5 text-[15px] leading-6 text-n-900">
              {result.reasons.map((reason) => <li key={reason}>{reason}</li>)}
            </ul>
            <p className="mt-3 text-[13px] leading-5 text-n-600">A rule of thumb to help you think it through, not financial advice. You know your tractor and your work better than any calculator.</p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
