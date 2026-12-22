import type { Metadata } from "next";
import { Atkinson_Hyperlegible, Pixelify_Sans, Sora, Tektur } from "next/font/google";
import { SiteAnalytics } from "@/components/site-analytics";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { siteConfig } from "@/lib/site-config";
import "./globals.css";
import "./forge-ui.css";
import "./workbench.css";
import "./field-guide.css";

const displayFont = Sora({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

const blockFont = Tektur({
  variable: "--font-block",
  subsets: ["latin"],
  weight: "variable",
  display: "swap",
});

const pixelFont = Pixelify_Sans({
  variable: "--font-pixel",
  subsets: ["latin"],
  weight: "variable",
  display: "swap",
});

const bodyFont = Atkinson_Hyperlegible({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: siteConfig.productName, template: `%s | ${siteConfig.name}` },
  description: "Plan Minecraft Java Edition anvil combinations with clear costs and shareable steps.",
  applicationName: siteConfig.name,
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/favicon.ico", sizes: "any" },
    ],
    shortcut: "/icons/favicon.ico",
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: siteConfig.name,
    title: siteConfig.productName,
    description: "Plan Minecraft Java Edition anvil combinations with clear costs and shareable steps.",
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.productName,
    description: "Plan Minecraft Java Edition anvil combinations with clear costs and shareable steps.",
  },
  other: {
    "toolfound-verify": "554f8254e9b5300613edd755fd5529fce7225e3871343ded",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${displayFont.variable} ${bodyFont.variable} ${blockFont.variable} ${pixelFont.variable}`}
      data-scroll-behavior="smooth"
    >
      <body>
        <a className="skip-link" href="#main-content">Skip to main content</a>
        <SiteHeader />
        <main id="main-content" tabIndex={-1}>{children}</main>
        <SiteFooter />
        <SiteAnalytics />
      </body>
    </html>
  );
}
