import type { Metadata, Viewport } from "next";
import { Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import { Suspense } from "react";

import { BottomNav } from "@/components/bottom-nav";
import { CrispLauncher } from "@/components/crisp-launcher";
import { CrispSection } from "@/components/crisp-chat";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SellerHeartbeat } from "@/components/seller-heartbeat";
import { AuthProvider } from "@/lib/auth";
import { CartProvider } from "@/lib/cart";
import { crispWebsiteId } from "@/lib/crisp";
import { CurrencyProvider } from "@/lib/currency-context";
import { TrustpilotProvider } from "@/lib/trustpilot-context";
import { getTrustpilotSummary } from "@/lib/trustpilot-data";

import "./globals.css";

const outfit = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://43123-651-us4.agent.cvm.dev"),
  title: {
    default: "Boostersforyou — game boosting",
    template: "%s · Boostersforyou",
  },
  description:
    "Game boosting from the Boostersforyou team. Rank climbs, placements, win boosts, and coaching.",
  icons: {
    icon: [
      { url: "/brand/badge.svg", type: "image/svg+xml" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    title: "Boostersforyou",
    description: "Game boosting, accounts, currency, and coaching.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Boostersforyou" }],
  },
  other: {
    "trustpilot-one-time-domain-verification-id": "d5ec849a-2916-41cc-b329-8088d50bf34a",
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const crispId = crispWebsiteId();
  const trustpilot = await getTrustpilotSummary();

  return (
    <html
      lang="en"
      className={`${outfit.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
        >
          Skip to content
        </a>
        <TrustpilotProvider summary={trustpilot}>
          <CurrencyProvider>
            <AuthProvider>
              <CartProvider>
                <SellerHeartbeat />
                <SiteHeader />
                <main id="content" className="flex-1 pb-24 md:pb-0">
                  {children}
                </main>
                <SiteFooter />
                <Suspense fallback={null}>
                  <BottomNav />
                  {crispId ? <CrispSection /> : null}
                  {crispId ? <CrispLauncher /> : null}
                </Suspense>
              </CartProvider>
            </AuthProvider>
          </CurrencyProvider>
        </TrustpilotProvider>
        {crispId ? (
          <>
            <Script id="crisp-init" strategy="beforeInteractive">
              {`window.$crisp=[];window.CRISP_WEBSITE_ID=${JSON.stringify(crispId)};window.$crisp.push(["config","color:theme",["purple"]]);window.$crisp.push(["config","color:mode",["dark"]]);window.$crisp.push(["config","position:offset",[[16,20],[12,84]]]);`}
            </Script>
            <Script src="https://client.crisp.chat/l.js" strategy="afterInteractive" />
          </>
        ) : null}
      </body>
    </html>
  );
}
