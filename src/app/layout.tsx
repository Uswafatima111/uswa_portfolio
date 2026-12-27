import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Signature } from "@/components/branding/Signature";
import { Cursor } from "@/components/cursor/Cursor";
import { Footer } from "@/components/footer/Footer";
import { InkLayer } from "@/components/ink/InkLayer";
import { Navigation } from "@/components/navigation/Navigation";
import { TransitionProvider } from "@/components/transitions/TransitionProvider";
import { siteUrl } from "@/data/social";
import { preludeGate } from "@/lib/prelude";
import { bodoni, instrument } from "./fonts";
import "./globals.css";

const title = "Uswa Fatima-Portfolio";
const description =
  "Portfolio of Uswa Fatima, full-stack developer and applied AI engineer. Full-stack applications and applied AI, including PulmoLens, MARIS and AMMA, presented in living ink.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: title, template: "%s | Uswa Fatima-Portfolio" },
  description,
  authors: [{ name: "Uswa Fatima", url: "https://github.com/Uswafatima111" }],
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: title, title, description, url: "/", images: [{ url: "/og.png", width: 1200, height: 630, alt: "Uswa Fatima, UF" }] },
  twitter: { card: "summary_large_image", title, description, images: ["/og.png"] },
};

export const viewport: Viewport = { themeColor: "#f2eee6", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${bodoni.variable} ${instrument.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: preludeGate }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <TransitionProvider>
          <Navigation />
          <aside aria-label="Signature">
            <Signature />
          </aside>
          {children}
          <Footer />
        </TransitionProvider>
        <Cursor />
        <InkLayer />
      </body>
    </html>
  );
}
