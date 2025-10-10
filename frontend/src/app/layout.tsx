import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import BubbleBackground from "@/components/BubbleBackground";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Nómina Agentes IA | Sistema de Nómina Inteligente",
  description: "Sistema automatizado de nómina colombiana con agentes de IA para cálculos precisos y cumplimiento legal",
  keywords: "nómina, colombia, agentes IA, recursos humanos, liquidación",
  authors: [{ name: "Agentes IA Cloud" }],
};

// Forzar renderizado dinámico completo
export const dynamic = 'force-dynamic';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className={`${inter.variable} font-sans antialiased relative`}>
        <BubbleBackground />
        <div className="relative z-10">
          {children}
        </div>
      </body>
    </html>
  );
}
