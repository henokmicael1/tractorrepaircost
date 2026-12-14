import type { Metadata } from "next";
import { site } from "@/config";
import { getAllPrices } from "@/lib/catalog";
import { listBrands, listRepairs } from "@/lib/normalize";

export const metadata: Metadata = {
  title: "Share what you paid for a tractor repair",
  description: `Tell ${site.name} what you paid. Each price is read before it is shown to other owners.`,
  alternates: { canonical: "/share" },
};

const errors: Record<string, string> = {
  brand: "Choose a brand. If yours is not in the list, type the name.",
  repair: "Choose the repair. If it is not in the list, type the job.",
  price: "Enter the price in dollars, from $1 to $80,000.",
  year: "Enter the year of the repair, or leave it blank.",
  provider: "Tell us who did the work.",
  photo: "Use a JPG, PNG, WEBP, or GIF photo.",
  "photo-heic": "That looks like an iPhone HEIC photo. Choose a JPG instead. The photo library can convert it.",
  "photo-big": "That photo is over 4 MB. Try a smaller one.",
  rate: "Please wait a little while, then try again.",
  busy: "We are catching up on new prices. Please try again later.",
  save: "We could not save that. Please try again.",
};

export default async function SharePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const prices = await getAllPrices();
  const brands = mergeOptions(
    listBrands(),
    prices.map((price) => ({ name: price.brand, slug: price.brandSlug })),
  );
  const repairs = mergeOptions(
    listRepairs(),
    prices.map((price) => ({ name: price.repair, slug: price.repairSlug })),
  );
  const sent = params.sent === "1";
  const error = params.error ? errors[params.error] : undefined;
  const brand = brands.some((item) => item.slug === params.brand) ? params.brand : params.brand ? "other" : "";
  const repair = repairs.some((item) => item.slug === params.repair) ? params.repair : params.repair ? "other" : "";

  return (
    <div>
      <h1 className="font-serif text-4xl leading-tight text-forest-dark">Share what you paid</h1>
      <p className="mt-3 text-lg leading-snug">Help other owners. We read each price before it goes on the site.</p>

      {sent ? (
        <div className="mt-5 rounded-3xl bg-moss px-5 py-5">
          <h2 className="font-serif text-3xl text-forest-dark">Thank you</h2>
          <p className="mt-2 text-lg">We will read this before other owners can see it.</p>
        </div>
      ) : null}

      {error ? (
        <p className="mt-5 rounded-2xl bg-gold px-4 py-3 text-lg font-bold" role="alert">
          {error}
        </p>
      ) : null}

      <form action="/api/submissions" method="post" encType="multipart/form-data" className="mt-5 space-y-4">
        <div className="hp" aria-hidden="true">
          <label>
            Company
            <input name="company" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        <div>
          <label htmlFor="brand" className="font-bold">
            Brand
          </label>
          <select id="brand" name="brand" required defaultValue={sent ? "" : brand} className="mt-2 w-full min-h-14 rounded-2xl border-2 border-line bg-card px-4 text-lg">
            <option value="">Select brand</option>
            {brands.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
            <option value="other">My brand is not listed</option>
          </select>
        </div>
        <div>
          <label htmlFor="brandOther" className="font-bold">
            Brand name, if it is not listed
          </label>
          <input id="brandOther" name="brandOther" defaultValue={sent ? "" : params.brandOther ?? ""} maxLength={40} className="mt-2 w-full min-h-14 rounded-2xl border-2 border-line bg-card px-4 text-lg" />
        </div>
        <div>
          <label htmlFor="model" className="font-bold">
            Tractor model
          </label>
          <input id="model" name="model" placeholder="L3901" defaultValue={sent ? "" : params.model ?? ""} maxLength={32} className="mt-2 w-full min-h-14 rounded-2xl border-2 border-line bg-card px-4 text-lg" />
        </div>
        <div>
          <label htmlFor="repair" className="font-bold">
            Repair
          </label>
          <select id="repair" name="repair" required defaultValue={sent ? "" : repair} className="mt-2 w-full min-h-14 rounded-2xl border-2 border-line bg-card px-4 text-lg">
            <option value="">Select repair</option>
            {repairs.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
            <option value="other">My repair is not listed</option>
          </select>
        </div>
        <div>
          <label htmlFor="repairOther" className="font-bold">
            Repair name, if it is not listed
          </label>
          <input id="repairOther" name="repairOther" defaultValue={sent ? "" : params.repairOther ?? ""} maxLength={60} className="mt-2 w-full min-h-14 rounded-2xl border-2 border-line bg-card px-4 text-lg" />
        </div>
        <div>
          <label htmlFor="price" className="font-bold">
            Price you paid (parts and labor)
          </label>
          <input id="price" name="price" inputMode="decimal" required placeholder="3600" defaultValue={sent ? "" : params.price ?? ""} className="mt-2 w-full min-h-14 rounded-2xl border-2 border-line bg-card px-4 text-lg" />
        </div>
        <div>
          <label htmlFor="year" className="font-bold">
            Year of the repair
          </label>
          <input id="year" name="year" inputMode="numeric" placeholder="2024" defaultValue={sent ? "" : params.year ?? ""} maxLength={4} className="mt-2 w-full min-h-14 rounded-2xl border-2 border-line bg-card px-4 text-lg" />
        </div>
        <fieldset>
          <legend className="font-bold">Who did the work?</legend>
          <div className="mt-2 space-y-2">
            <Choice value="dealer" label="Dealer" current={sent ? "" : params.provider} />
            <Choice value="independent" label="Independent shop" current={sent ? "" : params.provider} />
            <Choice value="diy" label="I did it myself" current={sent ? "" : params.provider} />
          </div>
        </fieldset>
        <div>
          <label htmlFor="region" className="font-bold">
            Zip or state, if you want
          </label>
          <input id="region" name="region" defaultValue={sent ? "" : params.region ?? ""} maxLength={40} autoComplete="postal-code" className="mt-2 w-full min-h-14 rounded-2xl border-2 border-line bg-card px-4 text-lg" />
          <p className="mt-1 text-sm text-muted">We show the state, not the zip, on the public page.</p>
        </div>
        <div>
          <label htmlFor="invoice" className="font-bold">
            Invoice photo, if you have one
          </label>
          <input id="invoice" name="invoice" type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="mt-2 block w-full text-base file:mr-3 file:min-h-12 file:rounded-xl file:border-0 file:bg-moss file:px-4 file:font-bold file:text-forest-dark" />
          <p className="mt-1 text-sm text-muted">A photo lets us mark the price verified. JPG or PNG, up to 4 MB.</p>
        </div>
        <button type="submit" className="inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-orange text-lg font-bold text-white">
          Help the next farmer
        </button>
      </form>
    </div>
  );
}

function Choice({ value, label, current }: { value: string; label: string; current?: string }) {
  return (
    <label className="choice">
      <input type="radio" name="provider" value={value} required defaultChecked={current === value} />
      {label}
    </label>
  );
}

function mergeOptions(base: { name: string; slug: string }[], extras: { name: string; slug: string }[]) {
  const seen = new Set(base.map((item) => item.slug));
  const merged = [...base];
  for (const item of extras) {
    if (seen.has(item.slug)) continue;
    seen.add(item.slug);
    merged.push(item);
  }
  return merged.sort((a, b) => a.name.localeCompare(b.name));
}
