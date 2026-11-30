import type { Metadata } from "next";
import type { ReactNode } from "react";

/* The frontend was scrapped 2026-11-30 (founder): a bare page, rebuilt feature by feature
 * from Claude Design on request (docs/APP.md, "Frontend"). The API routes under app/api
 * are the backend and keep working. */
export const metadata: Metadata = {
  title: "BS Proof",
  icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }] },
  // Not for search engines yet (kept from the previous site).
  robots: { index: false, follow: false, nocache: true },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
