"use client";

import { usePathname, useRouter } from "next/navigation";

export function FilterBar({
  paid,
  quoted,
  since,
  by,
  sort,
  sinceDisabled,
}: {
  paid: boolean;
  quoted: boolean;
  since: boolean;
  by: string;
  sort: string;
  sinceDisabled: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  function push(next: Record<string, string | undefined>) {
    const params = new URLSearchParams();
    const state = { paid: paid ? "1" : undefined, quoted: quoted ? "1" : undefined, since: since ? "2021" : undefined, by: by || undefined, sort: sort === "new" ? undefined : sort, ...next };
    for (const [key, value] of Object.entries(state)) {
      if (value) params.set(key, value);
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }
  const segment = "inline-flex min-h-12 min-w-16 items-center justify-center rounded-lg px-3 text-[16px] font-semibold transition duration-150";
  const selected = "bg-white text-ink shadow-card";
  const idle = "text-muted";
  return (
    <form className="grid gap-3 sm:grid-cols-2" action={pathname} method="get">
      <div className="inline-flex w-fit rounded-xl bg-soil p-1 sm:col-span-2" role="group" aria-label="Paid or quoted">
        <button type="button" className={`${segment} ${!paid && !quoted ? selected : idle}`} onClick={() => push({ paid: undefined, quoted: undefined })}>All</button>
        <button type="button" className={`${segment} ${paid ? selected : idle}`} onClick={() => push({ paid: "1", quoted: undefined })}>Paid</button>
        <button type="button" className={`${segment} ${quoted ? selected : idle}`} onClick={() => push({ quoted: "1", paid: undefined })}>Quoted</button>
      </div>
      <label className="grid gap-1 text-[16px] font-semibold">
        Who did the work
        <select name="by" defaultValue={by} className="h-14 rounded-xl border border-line bg-white px-3 text-[18px] font-normal" onChange={(event) => push({ by: event.target.value || undefined })}>
          <option value="">Anyone</option>
          <option value="dealer">Dealer</option>
          <option value="independent">Independent shop</option>
          <option value="diy">Myself</option>
        </select>
      </label>
      <label className="flex min-h-12 items-center gap-3 text-[16px] font-semibold">
        <input type="checkbox" name="since" value="2021" checked={since} disabled={sinceDisabled && !since} onChange={(event) => push({ since: event.target.checked ? "2021" : undefined })} />
        Since 2021 only
      </label>
      {sinceDisabled && !since ? <p className="text-[16px] text-muted">Fewer than 3 prices since 2021</p> : null}
      <label className="grid gap-1 text-[16px] font-semibold">
        Sort
        <select name="sort" defaultValue={sort} className="h-14 rounded-xl border border-line bg-white px-3 text-[18px] font-normal" onChange={(event) => push({ sort: event.target.value })}>
          <option value="new">Newest first</option>
          <option value="low">Lowest price</option>
          <option value="high">Highest price</option>
        </select>
      </label>
      <button type="submit" className="min-h-12 rounded-xl bg-field-tint px-4 text-[16px] font-semibold text-field sm:col-span-2 md:hidden">Apply filters</button>
    </form>
  );
}
