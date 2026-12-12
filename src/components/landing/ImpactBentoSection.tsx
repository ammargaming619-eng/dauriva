"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowRight, CheckCircle2, School } from "lucide-react";
import { NonCashCatalogModal } from "@/components/dashboard/NonCashCatalogModal";
import { useAppState } from "@/context/AppStateContext";
import { cn, formatNumber } from "@/lib/utils";

const CARBON_MONTHLY_BARS = [
  { month: "Jul", pct: 34 },
  { month: "Agu", pct: 46 },
  { month: "Sep", pct: 42 },
  { month: "Okt", pct: 62 },
  { month: "Nov", pct: 74 },
  { month: "Des", pct: 100 },
] as const;

export function ImpactBentoSection() {
  const {
    greenPoints,
    divertedKg,
    co2SavedKg,
    activities,
    redeemNonCashItem,
  } = useAppState();
  const shouldReduceMotion = Boolean(useReducedMotion());
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInView = useInView(chartRef, { once: true, amount: 0.25 });
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 4500);
    return () => clearTimeout(t);
  }, [toastMsg]);

  return (
    <section
      aria-labelledby="impact-bento-heading"
      style={{
        background:
          "linear-gradient(0deg, #0E9F6E 0%, #22C58B 28%, #6EE7B7 58%, #D1FAE5 82%, #F7FDF9 94%, #FFFFFF 100%)",
      }}
      className="relative overflow-hidden py-18 sm:py-22"
    >
      {/* Inverted Soft Bottom-Right Radial Sheen Matching EcoIslandsHubSection */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 82% 82%, rgba(255, 255, 255, 0.28) 0%, rgba(167, 243, 208, 0.14) 38%, transparent 66%)",
        }}
      />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6">
        {toastMsg && (
          <div
            role="status"
            className="mb-4 flex items-center gap-2 rounded-2xl border border-emerald-200/80 bg-white/95 px-4 py-2.5 text-xs font-semibold text-[#05241B] shadow-sm"
          >
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-[#0F5132]"
              aria-hidden="true"
            />
            <span>{toastMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* LEFT MAIN BENTO HERO CARD (7 Cols): Crisp Swiss Editorial White */}
          <div className="relative flex flex-col justify-center rounded-3xl border border-white/90 bg-white/95 p-7 shadow-[0_20px_50px_-24px_rgba(6,78,59,0.22)] sm:p-10 lg:col-span-7">
            <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
              {/* Left Editorial Copy & Actions */}
              <div className="space-y-5 md:col-span-6">
                <p className="font-mono text-[10.5px] font-semibold tracking-[0.14em] text-emerald-800 uppercase">
                  DAURIVA • DAUR, INOVASI &amp; VALUE
                </p>

                <h2
                  id="impact-bento-heading"
                  className="text-3xl leading-[1.05] font-extrabold tracking-[-0.035em] text-[#05241B] sm:text-[40px] lg:text-[44px]"
                >
                  Ubah Sampah Jadi Material Bernilai.
                </h2>

                <p className="text-sm leading-relaxed text-zinc-600">
                  Audit AI lewat kamera browser, rakit karya 3D bernilai guna,
                  dan alihkan beban TPA Piyungan.
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Link
                    href="/scan"
                    className="inline-flex items-center justify-center rounded-full bg-[#0F5132] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#146C43] active:scale-[0.98]"
                  >
                    Pindai Sekarang
                  </Link>
                  <Link
                    href="/peta"
                    className="inline-flex items-center justify-center rounded-full border border-zinc-200 bg-white px-6 py-3 text-sm font-semibold text-[#05241B] transition-colors hover:border-zinc-300 hover:bg-zinc-50 active:scale-[0.98]"
                  >
                    Lihat Peta Setor
                  </Link>
                </div>
              </div>

              {/* Right Authentic 3D Studio Render Visual (Zero AI-Slop) */}
              <div className="md:col-span-6">
                <div className="group relative overflow-hidden rounded-2xl border border-emerald-950/[0.08] bg-[#C9F0DF]">
                  {/* Crisp Top-Left Points Callout */}
                  <div className="absolute top-3 left-3 z-10 rounded-xl border border-zinc-200/80 bg-white/95 px-3 py-1.5 backdrop-blur-xs">
                    <p className="tabular-metrics text-sm font-extrabold tracking-tight text-[#0F5132]">
                      +40 Poin
                    </p>
                    <p className="text-[11px] font-medium text-zinc-600">
                      Pot Hidroponik PET
                    </p>
                  </div>

                  {/* Real Studio 3D Asset */}
                  <div className="relative aspect-square w-full overflow-hidden">
                    <Image
                      src="/images/studio-olah-pet-pot.png"
                      alt="Hasil rakitan Pot Hidroponik dari botol PET di Studio 3D DAURIVA"
                      width={512}
                      height={512}
                      loading="lazy"
                      decoding="async"
                      sizes="(max-width: 768px) 100vw, 420px"
                      draggable={false}
                      className={cn(
                        "h-full w-full object-cover select-none",
                        !shouldReduceMotion &&
                          "transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      )}
                    />
                  </div>

                  {/* Clean Hairline Technical Footer */}
                  <div className="flex items-center justify-between gap-2 border-t border-emerald-950/[0.08] bg-white/92 px-3.5 py-2.5">
                    <span className="font-mono text-[10px] font-semibold tracking-[0.1em] text-zinc-500 uppercase">
                      STUDIO 3D • BOTOL PET
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#05241B]">
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-amber-500"
                        aria-hidden="true"
                      />
                      <span>Garis Potong AR</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT STACKED BENTO COLUMN (5 Cols) */}
          <div className="flex min-w-0 flex-col gap-5 lg:col-span-5">
            {/* TOP-RIGHT: Obsidian-Emerald Telemetry Card + Gambar 3 Architectural Bar Chart */}
            <div className="rounded-3xl border border-emerald-400/15 bg-[#05241B] p-6 text-white shadow-[0_20px_50px_-24px_rgba(5,36,27,0.45)] sm:p-7">
              <div className="flex items-center justify-between gap-2">
                <h3 className="tabular-metrics text-base font-bold tracking-tight text-white sm:text-lg">
                  Rapor Hijau Bantul • {formatNumber(greenPoints)} Poin
                </h3>
                <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-emerald-300 uppercase">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-emerald-400"
                    aria-hidden="true"
                  />
                  <span>LIVE</span>
                </span>
              </div>

              {/* Clean Flat Metrics Row */}
              <div className="mt-5 grid grid-cols-2 gap-5 border-t border-white/10 pt-5">
                <div>
                  <p className="tabular-metrics text-2xl font-extrabold tracking-tight text-white">
                    {divertedKg.toFixed(1).replace(".", ",")} kg
                  </p>
                  <p className="mt-0.5 text-xs text-emerald-100/70">
                    Sampah Terselamatkan
                  </p>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div className="h-full w-[78%] rounded-full bg-[#22C58B]" />
                  </div>
                </div>

                <div>
                  <p className="tabular-metrics text-2xl font-extrabold tracking-tight text-white">
                    {co2SavedKg.toFixed(1).replace(".", ",")} kg
                  </p>
                  <p className="mt-0.5 text-xs text-emerald-100/70">
                    CO₂e Dicegah
                  </p>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div className="h-full w-[68%] rounded-full bg-amber-400" />
                  </div>
                </div>
              </div>

              {/* Gambar 3 Architectural Flat Bar Chart (No Background Track Capsules) */}
              <div
                ref={chartRef}
                className="mt-6 border-t border-white/10 pt-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-emerald-100/60 uppercase">
                    TREN PENGALIHAN 6 BULAN
                  </span>
                  <span className="tabular-metrics text-xs font-semibold text-emerald-300">
                    +92% TPA Piyungan
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-6 items-end gap-2">
                  {CARBON_MONTHLY_BARS.map((bar, idx) => {
                    const isLatest = idx === CARBON_MONTHLY_BARS.length - 1;
                    return (
                      <div
                        key={bar.month}
                        className="flex flex-col items-center gap-1.5"
                      >
                        <div className="flex h-14 w-full items-end">
                          <motion.div
                            style={{ height: `${bar.pct}%` }}
                            initial={{ scaleY: shouldReduceMotion ? 1 : 0 }}
                            animate={
                              chartInView || shouldReduceMotion
                                ? { scaleY: 1 }
                                : undefined
                            }
                            transition={{
                              duration: 0.6,
                              delay: shouldReduceMotion ? 0 : idx * 0.06,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className={cn(
                              "w-full origin-bottom rounded-t-sm",
                              isLatest ? "bg-[#34D399]" : "bg-[#A7F3D0]/30"
                            )}
                          />
                        </div>
                        <span className="font-mono text-[10px] text-emerald-100/55">
                          {bar.month}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Crisp Hairline Action Button */}
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => setIsCatalogOpen(true)}
                  className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] px-4 text-xs font-semibold text-white transition-colors hover:bg-white/[0.12] active:scale-[0.98]"
                >
                  Katalog Tukar Non-Tunai
                </button>
              </div>
            </div>

            {/* BOTTOM-RIGHT: Clean Hairline Rankings & Live Activity Card */}
            <div className="flex flex-1 flex-col justify-between rounded-3xl border border-white/90 bg-white/95 p-6 shadow-[0_20px_50px_-24px_rgba(6,78,59,0.18)]">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold tracking-tight text-[#05241B]">
                    Peringkat &amp; Aktivitas Bantul
                  </h3>
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F5132] transition-colors hover:text-[#146C43]"
                  >
                    <span>Lihat Semua</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>

                {/* Featured #1 School Row */}
                <div className="mt-3.5 flex items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-[#F7FBF9] px-3.5 py-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="tabular-metrics text-sm font-extrabold text-[#0F5132]">
                      #1
                    </span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-zinc-200/80 bg-white text-[#05241B]">
                      <School className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <p className="truncate text-sm font-bold text-[#05241B]">
                      SMKN 1 Bantul
                    </p>
                  </div>
                  <span className="tabular-metrics shrink-0 text-xs font-semibold text-zinc-600">
                    1.620 Poin
                  </span>
                </div>

                {/* Live Setoran Hairline Ledger */}
                <div className="mt-4">
                  <p className="font-mono text-[10px] font-semibold tracking-[0.12em] text-zinc-400 uppercase">
                    LIVE SETORAN
                  </p>
                  <div className="mt-2 divide-y divide-zinc-100">
                    {activities.slice(0, 2).map((act, idx) => (
                      <div
                        key={act.id}
                        className="flex items-start gap-2.5 py-2.5 text-xs first:pt-1 last:pb-0"
                      >
                        <span
                          className={cn(
                            "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full",
                            idx === 0 ? "bg-[#0F5132]" : "bg-zinc-300"
                          )}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-[#05241B]">
                            {act.title}
                          </p>
                          <p className="truncate text-[11px] text-zinc-500">
                            {act.locationOrModule} • {act.timestampLabel}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <NonCashCatalogModal
        isOpen={isCatalogOpen}
        greenPoints={greenPoints}
        onClose={() => setIsCatalogOpen(false)}
        onRedeem={(title, cost) => {
          const ok = redeemNonCashItem(title, cost);
          if (ok) {
            setIsCatalogOpen(false);
            setToastMsg(
              `Berhasil menukar "${title}" (${formatNumber(cost)} Poin Hijau).`
            );
          }
        }}
      />
    </section>
  );
}
