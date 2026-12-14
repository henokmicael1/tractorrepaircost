import Link from "next/link";
import { site } from "@/config";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-paper">
      <div className="mx-auto grid w-full max-w-[1120px] gap-8 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
        <nav aria-label="Prices">
          <h2 className="text-[16px] font-semibold">Prices</h2>
          <ul className="mt-3 space-y-2 text-[16px] leading-6">
            <li><Link className="text-field underline decoration-2" href="/repairs">Repairs</Link></li>
            <li><Link className="text-field underline decoration-2" href="/brands">Brands</Link></li>
          </ul>
        </nav>
        <nav aria-label="Tools">
          <h2 className="text-[16px] font-semibold">Tools</h2>
          <ul className="mt-3 space-y-2 text-[16px] leading-6">
            <li><Link className="text-field underline decoration-2" href="/check">Check a quote</Link></li>
            <li><Link className="text-field underline decoration-2" href="/add">Add your price</Link></li>
          </ul>
        </nav>
        <nav aria-label="About">
          <h2 className="text-[16px] font-semibold">About</h2>
          <ul className="mt-3 space-y-2 text-[16px] leading-6">
            <li><Link className="text-field underline decoration-2" href="/methodology">How we get prices</Link></li>
            <li><Link className="text-field underline decoration-2" href="/about">About us</Link></li>
            <li><Link className="text-field underline decoration-2" href="/privacy">Privacy</Link></li>
            <li><a className="text-field underline decoration-2" href="mailto:privacy@tractorrepaircost.com">privacy@tractorrepaircost.com</a></li>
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
