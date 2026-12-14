import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Inter, Plus_Jakarta_Sans, Source_Serif_4 } from "next/font/google";
import { site, siteOrigin } from "@/config";
import { brandContent } from "../../content/brands";
import { repairContent } from "../../content/repairs";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { primeWorker } from "@/lib/db";
import "./globals.css";

const sans = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

const display = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-heading",
  display: "swap",
});

const serif = Source_Serif_4({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-price",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: {
    default: `${site.name}: real prices tractor owners paid`,
    template: `%s | ${site.name}`,
  },
  description: "See what tractor owners paid for repairs, each with a source link. Then check if your shop quote is in the usual range.",
  applicationName: site.name,
};

export const viewport: Viewport = {
  themeColor: "#FAF7F0",
  width: "device-width",
  initialScale: 1,
};

const searchItems = [
  ...repairContent.map((repair) => ({ kind: "repair" as const, label: repair.name, href: `/repairs/${repair.slug}`, aliases: repair.aliases })),
  ...brandContent.map((brand) => ({ kind: "brand" as const, label: brand.name, href: `/${brand.slug}`, aliases: [brand.slug, ...(brand.aliases ?? [])] })),
];

export default async function RootLayout({ children }: LayoutProps<"/">) {
  await primeWorker();
  const beacon = (process.env.CF_BEACON_TOKEN ?? (globalThis as { __cfBeacon?: string }).__cfBeacon ?? "").trim();
  const beaconToken = /^[A-Za-z0-9_-]{8,80}$/.test(beacon) ? beacon : "";
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} ${serif.variable}`}>
      <body className="min-h-dvh bg-paper text-ink antialiased">
        {beaconToken ? (
          <Script src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon={JSON.stringify({ token: beaconToken })} strategy="afterInteractive" />
        ) : null}
        <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-card focus:px-3 focus:py-2">
          Skip to content
        </a>
        <SiteHeader items={searchItems} />
        <main id="content" className="mx-auto w-full max-w-[1120px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
