// FILE: src/app/layout.tsx
// v3 — Mounts the global <Navbar /> once for the entire app.
// Every page (public AND authenticated) now sees the same navbar.
import "./globals.css";
import type { Metadata } from "next";
import { AuthProvider } from "@/components/providers/auth-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";
import Navbar from "@/components/Navbar";

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  title: "ProdX - Product Intelligence",
  description:
    "Know what you're really buying. Scan any product barcode for safety ratings, authenticity analysis, and better alternatives.",
};

// Force dynamic rendering on every request so middleware's fresh cookies
// are always reflected in Server Components. Without this, Next.js may
// serve a cached version that shows stale auth state.
export const dynamic = 'force-dynamic'

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={cn("scroll-smooth", "font-sans", geist.variable)} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800;0,9..40,900;1,9..40,300;1,9..40,400&family=Instrument+Serif:ital@0;1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen relative overflow-x-hidden">
        <ThemeProvider>
          <AuthProvider>
            {/* ── GLOBAL NAVBAR ────────────────────────────────
                Rendered once, here, for every route. Do not mount
                a <Navbar /> in any page or sub-layout.            */}
            <Navbar />
            <div className="relative z-10">{children}</div>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}