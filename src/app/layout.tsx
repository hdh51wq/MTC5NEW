import type { Metadata, Viewport } from "next";
import { Amiri, Bodoni_Moda, Caveat, Cinzel, Jost, Pinyon_Script } from "next/font/google";
import "./globals.css";

// TRIAL 2026-11-25 (user request): Dlastone's fonts — Bodoni Moda for
// headings, Jost for body. The original fonts (Playfair Display +
// Cormorant Garamond) are saved in ~/workspace/mtc-fonts-original-2026-11-25/
// and can be restored by copying those two files back.
const jost = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-jost",
  display: "swap",
});

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-bodoni",
  display: "swap",
});

const amiri = Amiri({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  display: "swap",
});

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-cinzel",
  display: "swap",
});

const caveat = Caveat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-caveat",
  display: "swap",
});

// 2026-12-09 (user): Palace Script for the section titles + navbar.
// Palace Script MT is a licensed Monotype font with no free webfont, so
// the live site uses Pinyon Script, the closest free copperplate match
// on Google Fonts — same look. A Palace Script web licence would swap
// this one definition (and the --font-script var in globals.css).
const pinyon = Pinyon_Script({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-pinyon",
  display: "swap",
});

export const metadata: Metadata = {
  title: "MARBRERIE TUNIS CARTHAGE | Since 1989",
  description: "MARBRERIE TUNIS CARTHAGE — experts en marbre, granit et pierre naturelle depuis 1989.",
  openGraph: {
    title: "MARBRERIE TUNIS CARTHAGE | Since 1989",
    description: "Experts en marbre, granit et pierre naturelle depuis 1989.",
    siteName: "MARBRERIE TUNIS CARTHAGE",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body
        className={`${jost.variable} ${bodoni.variable} ${amiri.variable} ${cinzel.variable} ${caveat.variable} ${pinyon.variable} bg-brand-light text-brand-dark antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
