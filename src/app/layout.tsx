// FILE: src/app/layout.tsx
import "./globals.css";
import type { Metadata } from "next";
import { AuthProvider } from "@/components/providers/auth-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";

export const metadata: Metadata = {
  title: "ProdX - Product Intelligence",
  description: "Know what you're really buying. Scan any product barcode for safety ratings, authenticity analysis, and better alternatives.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth" suppressHydrationWarning>
      <body className="min-h-screen bg-white relative overflow-x-hidden">
        {/* Set default theme to light and disable system theme detection */}
        <ThemeProvider>
          <AuthProvider>
            {/* Interactive World Map Background */}
            
            {/* Main Content */}
            <div className="relative z-10">
              {children}
            </div>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}