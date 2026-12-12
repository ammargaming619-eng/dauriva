import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { AppStateProvider } from "@/context/AppStateContext";
import { RoleProvider } from "@/context/RoleContext";
import { RivaAssistant } from "@/components/RivaAssistant";
import { MobileBottomNav } from "@/components/shared/MobileBottomNav";
import { Navbar } from "@/components/shared/Navbar";
import { PageTransition } from "@/components/shared/PageTransition";
import { EcoAmbientDecorations } from "@/components/shared/EcoAmbientDecorations";
import { SplashIntro } from "@/components/landing/SplashIntro";
import "leaflet/dist/leaflet.css";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "DAURIVA — Daur + Inovasi + Value | Olah Dulu Baru Setor",
  description:
    "DAURIVA (Daur + Inovasi + Value — Olah Dulu Baru Setor): Platform AI daur ulang dan pengalihan sampah berbasis masyarakat & sekolah dengan Scan AI, Studio Perakitan 3D, Pameran Virtual 3D, Radar Pengalihan TPA GPS, dan Dashboard Pengelola.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-dvh bg-transparent text-zinc-900 antialiased">
        <RoleProvider>
          <AppStateProvider>
            <SplashIntro />
            <EcoAmbientDecorations />
            <Navbar />
            <main className="relative z-10 min-h-dvh pt-4 pb-20 md:pt-24 md:pb-0">
              <PageTransition>{children}</PageTransition>
            </main>
            <RivaAssistant />
            <MobileBottomNav />
          </AppStateProvider>
        </RoleProvider>
      </body>
    </html>
  );
}
