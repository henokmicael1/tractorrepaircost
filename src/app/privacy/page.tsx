import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/config";

export const metadata: Metadata = {
  title: "Privacy",
  description: `What ${site.name} collects, how invoice photos are handled, and how to ask us to delete a price.`,
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <article className="shell max-w-[680px] space-y-5 text-[18px] leading-7">
      <h1 className="font-display text-4xl leading-tight text-forest-dark">Privacy</h1>
      <p>This page says what {site.name} keeps, and what we do not show.</p>

      <section>
        <h2 className="text-xl font-bold">What you can send us</h2>
        <p className="mt-2">
          The price form asks for the brand, model, repair, price, year, and whether a dealer, an independent shop, or you did the work. Zip or state is optional. An invoice photo is optional.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold">Invoice photos</h2>
        <p className="mt-2">
          Only the person who reviews prices can open a photo. We delete the photo when the price is approved or rejected. If a photo sits unreviewed for 30 days, we delete it then. We can keep a note that a photo was attached, so a price can stay marked verified, but we do not keep the picture.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold">What other owners see</h2>
        <p className="mt-2">
          A shared price shows the brand, model, repair, price, year, and dealer, independent, or DIY. We never show a zip code. We may show the state. We do not show a shop name.
        </p>
        <p className="mt-2">
          Prices from public forums show the price and a link to the original thread. We do not republish the posts.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold">What we count</h2>
        <p className="mt-2">
          We count how the site is used: the search text and whether it found a page, quote checks by repair and whether the quote was high, low, or close, when someone starts, submits, or has a price approved, whether a photo was attached, share-link clicks, whether a repair or quote page was helpful, and the path of a page that was not found. These counts have no name, no photo, and no IP address. We do not count bots, and we do not count our own test runs. The review page shows human counts by day, plus the last 7 days and the last 30 days.
        </p>
        <p className="mt-2">
          If Cloudflare Web Analytics is turned on, its beacon is a separate counter from Cloudflare. We do not send it a price, a photo, or a search.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold">Ask us to delete something</h2>
        <p className="mt-2">
          Email <a className="font-bold text-forest underline" href="mailto:privacy@tractorrepaircost.com">privacy@tractorrepaircost.com</a> and tell us which price to remove. We will take it off the site.
        </p>
      </section>

      <p>
        <Link className="font-bold text-forest underline" href="/share">
          Back to the price form
        </Link>
      </p>
    </article>
  );
}
