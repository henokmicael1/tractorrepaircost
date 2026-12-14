import type { Metadata, Viewport } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import Link from "next/link";
import { site, siteOrigin } from "@/config";
import { Header } from "@/components/header";
import "./globals.css";

const body = Source_Sans_3({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-body",
});

const price = Fraunces({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-price",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: {
    default: `${site.name}: real prices tractor owners paid`,
    template: `%s · ${site.name}`,
  },
  description: "See real prices tractor owners paid for repairs, then check whether a shop quote is fair.",
  applicationName: site.name,
  openGraph: {
    title: `${site.name}: real prices tractor owners paid`,
    description: "See real prices tractor owners paid for repairs, then check whether a shop quote is fair.",
    siteName: site.name,
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#f3efe4",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} ${price.variable}`}>
      <body className="min-h-dvh antialiased">
        <div className="mx-auto min-h-dvh max-w-xl bg-paper text-ink shadow-[0_0_0_1px_rgba(28,43,30,0.06)]">
          <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-30 focus:bg-card focus:px-3 focus:py-2">
            Skip to content
          </a>
          <Header />
          <main id="content" className="px-4 py-6">
            {children}
          </main>
          <footer className="px-4 pb-10 text-sm leading-relaxed text-muted">
            <p>Prices come from public forum posts, plus receipts owners share here. We show the price and a link to the source. We do not republish the posts.</p>
            <p className="mt-2">This is not a shop, and it is not a quote for your tractor.</p>
            <p className="mt-4 flex gap-4">
              <Link className="font-bold text-forest underline" href="/privacy">
                Privacy
              </Link>
              <Link className="font-bold text-forest underline" href="/admin">
                Owner review
              </Link>
            </p>
          </footer>
        </div>
      </body>
    </html>
  );
}
