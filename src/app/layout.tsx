import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";

// Fontes servidas pelo próprio app (next/font) — sem requisição externa.
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
  axes: ["opsz", "SOFT"],
});

export const metadata: Metadata = {
  title: "Travessia de Conexões — HUB Pontos Diversos",
  description: "Descubra em 2 minutos o que o HUB Pontos Diversos tem para você.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#281060",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className={`${inter.variable} ${fraunces.variable}`}>{children}</body>
    </html>
  );
}
