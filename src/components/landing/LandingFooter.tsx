"use client";

import Link from "next/link";
import { ArrowUp } from "lucide-react";
import { MascotCapsule } from "@/components/shared/MascotCapsule";

const FITUR_LINKS = [
  { href: "/scan", label: "Scan AI & 3R" },
  { href: "/studio", label: "Studio Daur 3D" },
  { href: "/pameran", label: "Pameran Karya 3D" },
  { href: "/peta", label: "Peta Setor Se-DIY" },
] as const;

const EKOSISTEM_LINKS = [
  { href: "/dashboard", label: "Dashboard & Simulasi 3R" },
  { href: "/#alur-pengalihan", label: "Alur Pengalihan" },
  { href: "/#hub-ekosistem", label: "Hub 5 Modul" },
  { href: "/dashboard", label: "Mode Pengelola" },
] as const;

const KOMPETISI_ITEMS = [
  "PLAITHON 2026",
  "Tim RPL SMKN 1 Bantul",
  "Insentif Poin Hijau Non-Tunai",
  "5 Wilayah Se-DIY",
] as const;

export function LandingFooter() {
  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="bg-[#0E9F6E] pt-4">
      <footer className="relative overflow-hidden rounded-t-[28px] border-t border-white/20 bg-gradient-to-b from-[#06241B] via-[#041B14] to-[#02110D] text-white sm:rounded-t-[36px]">
        {/* Top Hairline White-Emerald Rim Sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"
        />

        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6 lg:pt-11">
          {/* Upper Brand + 3 Navigation Columns */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left Brand Column */}
            <div className="space-y-4 lg:col-span-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white shadow-sm">
                  <MascotCapsule size="xs" />
                </div>
                <span className="text-xl font-extrabold tracking-tight text-white">
                  DAUR<span className="text-emerald-300">IVA</span>
                </span>
              </div>

              <p className="max-w-sm text-sm leading-relaxed text-white/75">
                Ekosistem pemilah sampah berbasis AI Vision, Studio Daur 3D &amp;
                peta pengalihan Bank Sampah untuk warga dan sekolah di 5
                kabupaten/kota se-DIY.
              </p>

              <div className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#06241B] shadow-sm">
                <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10B981]" />
                <span>Radar Pengalihan Se-DIY Aktif • 100% Non-Tunai</span>
              </div>
            </div>

            {/* Right 3 Columns */}
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
              <div>
                <h3 className="text-xs font-bold tracking-wider text-white uppercase">
                  Fitur
                </h3>
                <ul className="mt-3.5 space-y-2">
                  {FITUR_LINKS.map((item) => (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        className="text-sm text-white/80 transition-colors hover:text-white"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-bold tracking-wider text-white uppercase">
                  Ekosistem
                </h3>
                <ul className="mt-3.5 space-y-2">
                  {EKOSISTEM_LINKS.map((item) => (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        className="text-sm text-white/80 transition-colors hover:text-white"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="col-span-2 sm:col-span-1">
                <h3 className="text-xs font-bold tracking-wider text-white uppercase">
                  Kompetisi
                </h3>
                <ul className="mt-3.5 space-y-2">
                  {KOMPETISI_ITEMS.map((text) => (
                    <li key={text} className="text-sm text-white/70">
                      {text}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Bottom Copyright + Back to Top Row */}
          <div className="mt-8 flex flex-col justify-between gap-4 border-t border-white/15 pt-5 sm:flex-row sm:items-center">
            <p className="text-xs text-white/60">
              © 2026 DAURIVA • Daerah Istimewa Yogyakarta — Sistem Insentif 100%
              Non-Tunai (Poin Hijau, Streak &amp; Rapor Hijau).
            </p>

            <button
              type="button"
              onClick={handleScrollTop}
              className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition-all hover:bg-white hover:text-[#06241B] active:scale-[0.98]"
            >
              <span>Kembali ke Atas</span>
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Dedicated Compact Bottom Display Wordmark: Lit by Default, Fades Out on Hover */}
        <div
          aria-hidden="true"
          className="group relative mt-4 w-full overflow-hidden px-4 pt-1 pb-2 select-none"
        >
          <p className="text-center text-[clamp(2.8rem,9vw,7rem)] font-black tracking-[-0.05em] leading-[0.86] text-white/[0.08]">
            DAURIVA
          </p>

          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center pt-1 pb-2 opacity-100 transition-opacity duration-300 group-hover:opacity-0"
            style={{
              maskImage:
                "radial-gradient(280px 135px at 50% 50%, black 0%, rgba(0, 0, 0, 0.55) 48%, transparent 86%)",
              WebkitMaskImage:
                "radial-gradient(280px 135px at 50% 50%, black 0%, rgba(0, 0, 0, 0.55) 48%, transparent 86%)",
            }}
          >
            <p className="bg-gradient-to-b from-white via-white to-emerald-200 bg-clip-text text-center text-[clamp(2.8rem,9vw,7rem)] font-black tracking-[-0.05em] leading-[0.86] text-transparent opacity-90">
              DAURIVA
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
