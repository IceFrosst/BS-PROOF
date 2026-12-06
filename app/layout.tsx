import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import type { ReactNode } from "react";

import "./globals.css";
import { strings } from "@/lib/ui/strings";

/* The rebuilt frontend (founder 2026-11-30), checkpoint 1 (docs/ui/UPDATES-01.md): the
 * Scan and List screens. The API routes under app/api are the backend. Manrope is
 * downloaded at build time and served from this site: the browser never calls Google. */
const manrope = Manrope({ subsets: ["latin", "latin-ext"], weight: ["500", "600", "700", "800"], display: "swap" });

export const metadata: Metadata = {
  // Founder 2026-12-06 (UPDATES-05 §5).
  title: strings.meta.title,
  description: strings.meta.description,
  icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }] },
  // Not for search engines yet (kept from the previous site).
  robots: { index: false, follow: false, nocache: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Draw under the notch and home bar; the layout pads itself with the safe-area insets.
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    // Light by default (UPDATES-01 §3); the menu switch changes data-theme for this visit only.
    <html lang="en" data-theme="light" className={manrope.className}>
      <body>{children}</body>
    </html>
  );
}
