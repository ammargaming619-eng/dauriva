"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, School } from "lucide-react";
import { NonCashCatalogModal } from "@/components/dashboard/NonCashCatalogModal";
import { useAppState } from "@/context/AppStateContext";
import { cn, formatNumber } from "@/lib/utils";

const STREAK_BARS = [42, 68, 54, 86, 62, 74, 96] as const;

function ExplodedHydroponicPetVisual({
  shouldReduceMotion,
}: {
  shouldReduceMotion: boolean;
}) {
  return (
    <div className="relative mx-auto w-full max-w-[320px] select-none">
      {/* +40 Poin • Pot Hidroponik PET Callout Badge */}
      <div className="relative z-10 inline-flex flex-col rounded-2xl border border-emerald-200/80 bg-white/95 px-3.5 py-2 shadow-md shadow-emerald-950/8 backdrop-blur-md">
        <span className="text-base font-extrabold tracking-tight text-[#15803D]">
          +40 Poin
        </span>
        <span className="text-[11px] font-semibold text-zinc-600">
          Pot Hidroponik PET
        </span>
      </div>

      {/* Interactive SVG Exploded-View PET Hydroponic Pot with Garis Potong AR */}
      <div className="relative -mt-4 h-[290px] w-full">
        <svg
          viewBox="0 0 320 310"
          className="h-full w-full overflow-visible"
          role="img"
          aria-label="Visual 3D Exploded-View Pot Hidroponik Botol PET dengan Garis Potong AR"
        >
          <defs>
            <linearGradient id="dauriva-pet-glass" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.88" />
              <stop offset="48%" stopColor="#BAE6FD" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0.72" />
            </linearGradient>
            <linearGradient id="dauriva-pet-water" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#2563EB" stopOpacity="0.28" />
            </linearGradient>
            <linearGradient id="dauriva-leaf-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4ADE80" />
              <stop offset="100%" stopColor="#15803D" />
            </linearGradient>
          </defs>

          {/* Soft Ground Contact Shadow */}
          <ellipse
            cx="154"
            cy="288"
            rx="62"
            ry="11"
            fill="rgba(5, 36, 27, 0.12)"
          />

          {/* Orbit Assembly Dashed AR Guides */}
          <ellipse
            cx="155"
            cy="152"
            rx="78"
            ry="54"
            transform="rotate(-24 155 152)"
            fill="none"
            stroke="#10B981"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            opacity="0.75"
          />
          <ellipse
            cx="158"
            cy="158"
            rx="86"
            ry="48"
            transform="rotate(28 158 158)"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            opacity="0.72"
          />

          {/* Pointer from +40 Poin Badge to Plant */}
          <path
            d="M 54 16 L 54 56 L 106 86"
            fill="none"
            stroke="#10B981"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <circle cx="106" cy="86" r="3" fill="#10B981" />

          {/* BOTTOM PART: PET Reservoir Cylinder */}
          <g transform="translate(0, 4)">
            <path
              d="M 110 176 L 110 256 C 110 274, 132 280, 152 276 C 172 280, 194 274, 194 256 L 194 176 Z"
              fill="url(#dauriva-pet-glass)"
              stroke="#93C5FD"
              strokeWidth="1.6"
            />
            {/* Nutrient Water Inside Reservoir */}
            <path
              d="M 114 218 Q 152 226, 190 218 L 190 254 C 190 270, 170 274, 152 270 C 134 274, 114 270, 114 254 Z"
              fill="url(#dauriva-pet-water)"
            />
            <ellipse
              cx="152"
              cy="218"
              rx="38"
              ry="7"
              fill="#BAE6FD"
              fillOpacity="0.65"
            />
            {/* Bottle Texture Ribs */}
            <ellipse
              cx="152"
              cy="202"
              rx="41"
              ry="7"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.55"
              strokeWidth="1.2"
            />
            <ellipse
              cx="152"
              cy="238"
              rx="41"
              ry="7"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.45"
              strokeWidth="1.2"
            />
            {/* Garis Potong AR Highlight Ellipse */}
            <ellipse
              cx="152"
              cy="176"
              rx="44"
              ry="10"
              fill="none"
              stroke="#F59E0B"
              strokeWidth="2.2"
              strokeDasharray="6 4"
            />
          </g>

          {/* MIDDLE FLOATING PART: Plant + Net Pot + Capillary Roots */}
          <motion.g
            animate={shouldReduceMotion ? undefined : { y: [0, -5, 0] }}
            transition={
              shouldReduceMotion
                ? undefined
                : { duration: 4.2, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }
            }
          >
            {/* Capillary Root Strands */}
            <path
              d="M 148 168 C 145 184, 141 196, 144 212 M 154 168 C 156 186, 158 198, 154 214 M 158 168 C 163 182, 166 192, 163 206"
              fill="none"
              stroke="#78350F"
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.72"
            />
            {/* Dark Hydroponic Net Cup & Cocopeat */}
            <path
              d="M 122 126 L 182 126 L 172 170 L 132 170 Z"
              fill="#1E293B"
              stroke="#0F172A"
              strokeWidth="1.5"
            />
            <ellipse cx="152" cy="126" rx="30" ry="7.5" fill="#451A03" />

            {/* Vibrant Hydroponic Leaves */}
            <path
              d="M 152 126 C 142 104, 114 96, 98 106 C 110 120, 134 126, 152 126 Z"
              fill="url(#dauriva-leaf-grad)"
            />
            <path
              d="M 152 126 C 162 100, 188 92, 204 102 C 194 118, 170 126, 152 126 Z"
              fill="url(#dauriva-leaf-grad)"
            />
            <path
              d="M 152 124 C 142 92, 134 74, 152 66 C 168 74, 160 94, 152 124 Z"
              fill="#22C55E"
            />
            <path
              d="M 152 124 C 132 102, 116 86, 124 72 C 138 78, 146 98, 152 124 Z"
              fill="#16A34A"
            />
            <path
              d="M 152 124 C 168 104, 184 86, 178 72 C 164 78, 158 98, 152 124 Z"
              fill="#4ADE80"
            />
          </motion.g>

          {/* TOP EXPLODED PART: Tilted Bottle Funnel & Green Cap */}
          <motion.g
            transform="rotate(14 198 54)"
            animate={shouldReduceMotion ? undefined : { y: [0, -7, 0] }}
            transition={
              shouldReduceMotion
                ? undefined
                : { duration: 4.8, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }
            }
          >
            {/* Upper PET Cone */}
            <path
              d="M 184 26 L 210 26 C 228 42, 240 62, 242 84 L 152 84 C 154 62, 166 42, 184 26 Z"
              fill="url(#dauriva-pet-glass)"
              stroke="#93C5FD"
              strokeWidth="1.6"
            />
            <ellipse
              cx="197"
              cy="84"
              rx="45"
              ry="10"
              fill="none"
              stroke="#64748B"
              strokeWidth="1.4"
              strokeDasharray="4 4"
            />
            {/* Emerald Bottle Cap */}
            <rect
              x="181"
              y="8"
              width="32"
              height="19"
              rx="5"
              fill="#15803D"
              stroke="#14532D"
              strokeWidth="1.4"
            />
            <rect
              x="185"
              y="11"
              width="8"
              height="13"
              rx="2"
              fill="#4ADE80"
              opacity="0.45"
            />
          </motion.g>

          {/* Pointer + Label: Garis Potong AR */}
          <path
            d="M 196 178 L 246 178 L 246 218"
            fill="none"
            stroke="#D97706"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          <circle cx="196" cy="178" r="3" fill="#F59E0B" />
          <text
            x="246"
            y="234"
            textAnchor="middle"
            className="fill-[#05241B] text-[11px] font-bold"
          >
            Garis Potong AR
          </text>
        </svg>
      </div>
    </div>
  );
}

export function DaurivaHeroBentoSection() {
  const { greenPoints, streakDays, divertedKg, co2SavedKg, activities, redeemNonCashItem } =
    useAppState();
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 4500);
    return () => clearTimeout(t);
  }, [toastMsg]);

  return (
    <section
      aria-label="DAURIVA Ekosistem Daur Ulang & Telemetri Bantul"
      className="relative bg-gradient-to-b from-[#D2ECE3] via-[#C6E6DC] to-[#D8EFE7] pt-6 pb-10 md:pt-28 md:pb-14"
    >
      <div className="mx-auto w-full max-w-[1340px] px-4 sm:px-6">
        {toastMsg && (
          <div
            role="status"
            className="mb-4 flex items-center gap-2 rounded-2xl border border-white bg-white/95 px-4 py-2.5 text-xs font-semibold text-[#05241B] shadow-md"
          >
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <span>{toastMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* LEFT MAIN HERO CARD (7 Cols): High-Contrast Crisp White */}
          <div className="relative flex flex-col justify-center overflow-hidden rounded-3xl border border-white bg-white/95 p-6 shadow-xl shadow-emerald-950/8 sm:p-10 lg:col-span-7">
            <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
              {/* Hero Title & Actions */}
              <div className="space-y-5 md:col-span-6">
                <h1 className="text-4xl leading-[1.05] font-extrabold tracking-[-0.035em] text-[#05241B] sm:text-[44px] xl:text-[50px]">
                  Ubah Sampah Jadi Material Bernilai.
                </h1>

                <p className="text-sm leading-relaxed text-zinc-600 sm:text-[15px]">
                  DAURIVA • Daur, Inovasi &amp; Value — Audit AI, rakit karya
                  3D, dan alihkan beban TPA.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/scan"
                    className="inline-flex items-center justify-center rounded-full bg-[#16A34A] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/25 transition-all hover:bg-[#15803D] active:scale-[0.98]"
                  >
                    Pindai Sekarang
                  </Link>
                  <Link
                    href="/peta"
                    className="inline-flex items-center justify-center rounded-full border border-zinc-200 bg-white px-6 py-3 text-sm font-semibold text-[#05241B] shadow-2xs transition-colors hover:bg-emerald-50/70 active:scale-[0.98]"
                  >
                    Lihat Peta Setor
                  </Link>
                </div>
              </div>

              {/* Exploded-View 3D Hydroponic Pot Visual */}
              <div className="md:col-span-6">
                <ExplodedHydroponicPetVisual
                  shouldReduceMotion={shouldReduceMotion}
                />
              </div>
            </div>
          </div>

          {/* RIGHT STACKED BENTO COLUMN (5 Cols) */}
          <div className="flex min-w-0 flex-col gap-5 lg:col-span-5">
            {/* TOP RIGHT: Dark Obsidian Telemetry Card */}
            <div className="rounded-3xl border border-emerald-400/15 bg-[#05241B] p-6 text-white shadow-xl shadow-emerald-950/20">
              <div className="flex items-center justify-between gap-2">
                <h2 className="tabular-metrics text-base font-extrabold tracking-tight text-white sm:text-lg">
                  Rapor Hijau Bantul • {formatNumber(greenPoints)} Poin
                </h2>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[10.5px] font-bold tracking-wider text-emerald-300 uppercase">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  LIVE
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                {/* Left Metrics: Streak + 92% Diversion + Catalog Button */}
                <div className="flex flex-col justify-between space-y-3">
                  <div>
                    <p className="text-[11px] font-medium text-emerald-100/70">
                      {streakDays} Hari • Streak
                    </p>
                    <div
                      className="mt-2 flex items-end gap-1.5"
                      aria-hidden="true"
                    >
                      {STREAK_BARS.map((pct, i) => (
                        <div
                          key={i}
                          className="flex h-9 flex-1 items-end overflow-hidden rounded-sm bg-white/10"
                        >
                          <div
                            style={{ height: `${pct}%` }}
                            className="w-full rounded-sm bg-gradient-to-t from-[#059669] to-[#34D399]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="tabular-metrics text-xl font-extrabold text-emerald-400">
                      +92%
                    </p>
                    <p className="text-xs text-emerald-100/75">
                      Pengalihan TPA Piyungan
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsCatalogOpen(true)}
                    className="inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.08] px-4 text-xs font-semibold text-white transition-colors hover:bg-white/[0.16] active:scale-[0.98]"
                  >
                    Katalog Tukar Non-Tunai
                  </button>
                </div>

                {/* Right Metrics: Saved Kg + CO2e Prevented */}
                <div className="flex flex-col justify-between space-y-4">
                  <div>
                    <p className="tabular-metrics text-2xl font-extrabold text-white">
                      {divertedKg.toFixed(1).replace(".", ",")} kg
                    </p>
                    <p className="mt-0.5 text-xs text-emerald-100/70">
                      Sampah Terselamatkan
                    </p>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/12">
                      <div className="h-full w-[78%] rounded-full bg-[#22C55E]" />
                    </div>
                  </div>

                  <div>
                    <p className="tabular-metrics text-2xl font-extrabold text-white">
                      {co2SavedKg.toFixed(1).replace(".", ",")} kg
                    </p>
                    <p className="mt-0.5 text-xs text-emerald-100/70">
                      CO₂e Dicegah
                    </p>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/12">
                      <div className="h-full w-[68%] rounded-full bg-gradient-to-r from-[#22C55E] to-[#F59E0B]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* BOTTOM RIGHT: Crisp White Rankings & Activity Bantul */}
            <div className="flex flex-1 flex-col justify-between rounded-3xl border border-white bg-white/95 p-6 shadow-xl shadow-emerald-950/8">
              <div>
                <h2 className="text-base font-extrabold text-[#05241B]">
                  Peringkat &amp; Aktivitas Bantul
                </h2>

                {/* #1 Featured Row */}
                <div className="mt-3 flex items-center gap-3 rounded-2xl border border-emerald-100 bg-[#F4FAF7] px-3.5 py-2.5">
                  <span className="tabular-metrics text-sm font-extrabold text-emerald-700">
                    #1
                  </span>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-white text-[#05241B]">
                    <School className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#05241B]">
                      SMKN 1 Bantul
                    </p>
                    <p className="tabular-metrics text-xs font-medium text-zinc-500">
                      1.620 Poin
                    </p>
                  </div>
                </div>

                {/* Live Setoran Mini List */}
                <div className="mt-4">
                  <p className="font-mono text-[10.5px] font-bold tracking-[0.1em] text-zinc-400 uppercase">
                    LIVE SETORAN
                  </p>
                  <div className="mt-2.5 space-y-2.5">
                    {activities.slice(0, 2).map((act, idx) => (
                      <div
                        key={act.id}
                        className="flex items-start gap-2.5 text-xs"
                      >
                        <span
                          className={cn(
                            "mt-1 h-2 w-2 shrink-0 rounded-full",
                            idx === 0 ? "bg-emerald-500" : "bg-zinc-400"
                          )}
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
