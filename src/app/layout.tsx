import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import Script from "next/script";
import { ActionCounts } from "@/components/action-counts";
import { Archivo, Inter } from "next/font/google";
import { site, siteOrigin } from "@/config";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { copyWorkerSecrets } from "@/lib/db";
import { socialImages } from "@/lib/seo";
import "./globals.css";

const sans = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

const display = Archivo({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-heading",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: {
    default: `${site.name}: real tractor repair prices owners paid`,
    template: `%s | ${site.name}`,
  },
  description: "See what tractor owners paid for repairs, each with a source link. Then check if your shop quote is in the usual range.",
  applicationName: site.name,
  openGraph: { type: "website", siteName: site.name, locale: "en_US", images: socialImages },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#10161C",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  await copyWorkerSecrets();
  const beacon = (process.env.CF_BEACON_TOKEN ?? (globalThis as { __cfBeacon?: string }).__cfBeacon ?? "").trim();
  const beaconToken = /^[A-Za-z0-9_-]{8,80}$/.test(beacon) ? beacon : "";
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`}>
      <body className="flex min-h-dvh flex-col bg-white text-n-900 antialiased">
        {beaconToken ? (
          <Script src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon={JSON.stringify({ token: beaconToken })} strategy="afterInteractive" />
        ) : null}
        <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-white focus:px-3 focus:py-2">
          Skip to content
        </a>
        <SiteHeader />
        <main id="content" className="flex-1">{children}</main>
        <SiteFooter />
        <Suspense fallback={null}><ActionCounts /></Suspense>
      </body>
    </html>
  );
}
