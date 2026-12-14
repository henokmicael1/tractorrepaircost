"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { SelectField } from "@/components/ui/select";
import { Sheet } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";

export function FilterToolbar({
  paid,
  quoted,
  since,
  by,
  sort,
  counts,
}: {
  paid: boolean;
  quoted: boolean;
  since: boolean;
  by: string;
  sort: string;
  counts: { all: number; paid: number; quoted: number };
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [filters, setFilters] = useState(false);
  function push(next: Record<string, string | undefined>) {
    const state = {
      paid: paid ? "1" : undefined,
      quoted: quoted ? "1" : undefined,
      since: since ? "2021" : undefined,
      by: by || undefined,
      sort: sort === "new" ? undefined : sort,
      ...next,
    };
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(state)) if (value) params.set(key, value);
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }
  const mode = paid ? "paid" : quoted ? "quoted" : "all";
  const activeFilters = (by ? 1 : 0) + (since ? 1 : 0);
  return (
    <div className="flex h-auto flex-wrap items-center gap-3 py-2 md:h-12 md:flex-nowrap" data-testid="price-toolbar">
      <div className="flex h-12 w-full overflow-hidden rounded-[4px] border border-n-300 md:h-10 md:w-auto" role="group" aria-label="Paid or quoted">
        <Seg label={`All ${counts.all}`} active={mode === "all"} onClick={() => push({ paid: undefined, quoted: undefined })} />
        <Seg label={`Paid ${counts.paid}`} active={mode === "paid"} disabled={counts.paid === 0} onClick={() => push({ paid: "1", quoted: undefined })} />
        <Seg label={`Quoted ${counts.quoted}`} active={mode === "quoted"} disabled={counts.quoted === 0} onClick={() => push({ quoted: "1", paid: undefined })} />
      </div>
      <div className="hidden items-center gap-3 md:flex">
        <SelectField label="" value={by || "any"} onValueChange={(value) => push({ by: value === "any" ? undefined : value })} placeholder="Anyone" options={whoOptions} />
        <button type="button" className={cn("h-10 rounded-[4px] border px-3 text-[14px] font-semibold", since ? "border-ink bg-ink text-white" : "border-n-300")} onClick={() => push({ since: since ? undefined : "2021" })}>Since 2021</button>
      </div>
      <button type="button" className="h-12 flex-1 rounded-[4px] border border-n-300 text-[15px] font-semibold md:hidden" onClick={() => setFilters(true)}>Filters{activeFilters ? ` (${activeFilters})` : ""}</button>
      <div className="hidden md:ml-auto md:block">
        <SelectField value={sort || "new"} onValueChange={(value) => push({ sort: value === "new" ? undefined : value })} placeholder="Newest" options={sortOptions} />
      </div>
      <div className="md:hidden flex-1">
        <SelectField value={sort || "new"} onValueChange={(value) => push({ sort: value === "new" ? undefined : value })} placeholder="Newest" options={sortOptions} />
      </div>
      <Sheet open={filters} onOpenChange={setFilters} title="Filters" side="bottom">
        <div className="grid gap-4 p-4">
          <SelectField label="Who did the work" value={by || "any"} onValueChange={(value) => push({ by: value === "any" ? undefined : value })} placeholder="Anyone" options={whoOptions} />
          <button type="button" className={cn("h-12 rounded-[4px] border text-[15px] font-semibold", since ? "border-ink bg-ink text-white" : "border-n-300")} onClick={() => push({ since: since ? undefined : "2021" })}>Since 2021</button>
        </div>
      </Sheet>
    </div>
  );
}

const whoOptions = [
  { value: "any", label: "Anyone" },
  { value: "dealer", label: "Dealer" },
  { value: "independent", label: "Independent" },
  { value: "diy", label: "DIY" },
];
const sortOptions = [
  { value: "new", label: "Newest" },
  { value: "low", label: "Lowest price" },
  { value: "high", label: "Highest price" },
];

function Seg({ label, active, onClick, disabled = false }: { label: string; active: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" disabled={disabled} className={cn("h-full flex-1 border-r border-n-300 px-3 text-[14px] font-semibold last:border-r-0 disabled:text-n-400 md:flex-none", active ? "bg-ink text-white" : "bg-white")} onClick={onClick}>
      {label}
    </button>
  );
}
