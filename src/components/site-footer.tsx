import Link from "next/link";
import { site } from "@/config";
import { TractorMark } from "./site-header";

export function SiteFooter() {
  return (
    <footer className="mt-16 bg-soil">
      <div className="mx-auto flex w-full max-w-[1120px] items-center gap-2 px-4 pt-12 sm:px-6 lg:px-8">
        <TractorMark />
        <p className="font-display text-[18px] font-semibold">{site.name}</p>
      </div>
      <div className="mx-auto grid w-full max-w-[1120px] gap-8 px-4 py-8 sm:px-6 md:grid-cols-3 lg:px-8">
        <nav aria-label="Prices">
          <h2 className="text-[16px] font-semibold">Prices</h2>
          <ul className="mt-3 space-y-2 text-[16px] leading-6">
            <li><Link className="text-ink no-underline hover:underline" href="/repairs">Repairs</Link></li>
            <li><Link className="text-ink no-underline hover:underline" href="/brands">Brands</Link></li>
          </ul>
        </nav>
        <nav aria-label="Tools">
          <h2 className="text-[16px] font-semibold">Tools</h2>
          <ul className="mt-3 space-y-2 text-[16px] leading-6">
            <li><Link className="text-ink no-underline hover:underline" href="/check">Check a quote</Link></li>
            <li><Link className="text-ink no-underline hover:underline" href="/add">Add your price</Link></li>
          </ul>
        </nav>
        <nav aria-label="About">
          <h2 className="text-[16px] font-semibold">About</h2>
          <ul className="mt-3 space-y-2 text-[16px] leading-6">
            <li><Link className="text-ink no-underline hover:underline" href="/methodology">How we get prices</Link></li>
            <li><Link className="text-ink no-underline hover:underline" href="/labor-rates">Dealer vs independent labor</Link></li>
            <li><Link className="text-ink no-underline hover:underline" href="/about">About us</Link></li>
            <li><Link className="text-ink no-underline hover:underline" href="/privacy">Privacy</Link></li>
            <li><a className="text-ink no-underline hover:underline" href="mailto:privacy@tractorrepaircost.com">privacy@tractorrepaircost.com</a></li>
          </ul>
        </nav>
      </div>
      <div className="mx-auto w-full max-w-[1120px] px-4 pb-12 text-[16px] leading-6 text-muted sm:px-6 lg:px-8">
        <p>
          {site.name} shows prices reported by owners and found in public forums. It is not a shop and these are not quotes. Prices vary by tractor, parts and location.
        </p>
        <p className="mt-3">© {new Date().getFullYear()} {site.name}</p>
      </div>
    </footer>
  );
}
