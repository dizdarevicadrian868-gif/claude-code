import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { Providers } from "@/components/Providers";
import { Splash, SPLASH_SCRIPT } from "@/components/ui/Splash";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Scent Crown", template: "%s · Scent Crown" },
  description: "Discover perfumes, battle them, and build your collection.",
  applicationName: "Scent Crown",
  appleWebApp: { capable: true, title: "Scent Crown", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#0B0B0E",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: the splash script may set data-splash on <html> before React hydrates.
    <html lang="en" className={`${cormorant.variable} ${inter.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SPLASH_SCRIPT }} />
        <noscript>
          <style>{"#sc-splash{display:none}"}</style>
        </noscript>
      </head>
      <body className="antialiased">
        <Splash />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
