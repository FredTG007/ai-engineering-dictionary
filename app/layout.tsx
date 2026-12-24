import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import type { ReactNode } from "react";
import { SHARE_IMAGE, SITE_AUTHOR, SITE_DESCRIPTION, SITE_NAME, X_HANDLE, siteUrl } from "@/lib/seo/siteMeta";
import { DEFAULT_PALETTE_ID, paletteBootScript } from "@/lib/theme/palettes";
import { preloadFonts } from "./fonts";
import "./globals.css";

const homeTitle = `${SITE_NAME}, by ${SITE_AUTHOR}`;
const shareImage = { url: SHARE_IMAGE.path, width: SHARE_IMAGE.width, height: SHARE_IMAGE.height, alt: `${SITE_NAME}: a subway map of AI engineering terms` };

export const metadata: Metadata = {
  metadataBase: siteUrl(process.env),
  title: homeTitle,
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_AUTHOR }],
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: SITE_NAME, title: homeTitle, description: SITE_DESCRIPTION, url: "/", images: [shareImage], locale: "en_US" },
  twitter: { card: "summary_large_image", creator: X_HANDLE, title: homeTitle, description: SITE_DESCRIPTION, images: [shareImage] },
  icons: {
    icon: [{ url: "/favicon.ico", sizes: "any" }, { url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Draw edge to edge, so env(safe-area-inset-*) reports the notch and home indicator; the app keeps its chrome inside them (app/globals.css).
  viewportFit: "cover",
  themeColor: "#f4eedf",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-palette={DEFAULT_PALETTE_ID} suppressHydrationWarning>
      <head>
        {preloadFonts.map((href) => <link key={href} rel="preload" as="font" type="font/woff2" href={href} crossOrigin="anonymous" />)}
        <script dangerouslySetInnerHTML={{ __html: paletteBootScript() }} />
      </head>
      <body>
        {children}
        {/* Vercel Web Analytics: cookieless page views, loaded from /_vercel/insights on the deployed site only. */}
        <Analytics />
      </body>
    </html>
  );
}
