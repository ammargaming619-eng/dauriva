"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Leaf,
  MapPin,
  Recycle,
  Scale,
  Sparkles,
  Users,
} from "lucide-react";
import {
  BANTUL_ORIGIN_COORDS,
  DIY_REGIONS,
  getStatusDisplayLabel,
} from "@/lib/data/bantul-locations";
import type {
  BankSampahLocation,
  DiyRegion,
  ScanPresetId,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { calculateDistanceKm, formatDistanceId } from "@/lib/utils/geo";

export type ScanSmartCardMode = "IDLE" | "RECYCLABLE" | "NON_RECYCLABLE";

interface SessionImpactStats {
  scanCount: number;
  totalWeightGram: number;
  totalPoints: number;
}

interface ScanSmartBottomCardProps {
  mode: ScanSmartCardMode;
  materialLabel: string;
  wasteKind?: "organik" | "residu";
  estimatedWeightGram: number;
  sessionStats: SessionImpactStats;
  locations: BankSampahLocation[];
  onSelectQuickSample: (presetId: ScanPresetId) => void;
}

type RegionTab = "all" | DiyRegion;

const QUICK_SAMPLES: {
  id: ScanPresetId;
  label: string;
  badge: string;
}[] = [
  { id: "clean_pet", label: "Sampel Botol PET", badge: "Daur Ulang" },
  { id: "clean_cardboard", label: "Sampel Kardus", badge: "Daur Ulang" },
  { id: "sachet_residu", label: "Sampel Sachet Residu", badge: "Residu" },
];

const REGION_TABS: { value: RegionTab; shortLabel: string }[] = [
  { value: "all", shortLabel: "Semua DIY" },
  { value: "Bantul", shortLabel: "Bantul" },
  { value: "Sleman", shortLabel: "Sleman" },
  { value: "Kota Yogyakarta", shortLabel: "Kota Jogja" },
  { value: "Kulon Progo", shortLabel: "Kulon Progo" },
  { value: "Gunungkidul", shortLabel: "Gunungkidul" },
];

function getPrepGuidanceForMaterial(materialLabel: string): {
  checklist: string[];
  priceRange: string;
} {
  const m = materialLabel.toLowerCase();
  if (m.includes("kardus") || m.includes("karton") || m.includes("kertas")) {
    return {
      checklist: [
        "Pastikan kardus kering & bebas noda minyak",
        "Lepas lakban plastik dan staples logam",
        "Lipat pipih agar hemat ruang simpan",
      ],
      priceRange: "Rp 1.500 – Rp 2.500 / kg",
    };
  }
  if (m.includes("kaleng") || m.includes("aluminium") || m.includes("tin")) {
    return {
      checklist: [
        "Kosongkan sisa minuman & bilas hingga bersih",
        "Tiriskan air sampai bagian dalam kering",
        "Pipihkan perlahan untuk menghemat ruang",
      ],
      priceRange: "Rp 8.000 – Rp 12.000 / kg",
    };
  }
  if (m.includes("kaca")) {
    return {
      checklist: [
        "Buang sisa cairan dan bilas bersih",
        "Lepas tutup logam atau plastik terpisah",
        "Simpan utuh dalam wadah aman anti pecah",
      ],
      priceRange: "Rp 800 – Rp 1.500 / kg",
    };
  }
  return {
    checklist: [
      "Buang sisa cairan & bilas bersih",
      "Lepas label kemasan plastik",
      "Remukkan botol agar hemat ruang",
    ],
    priceRange: "Rp 2.800 – Rp 3.500 / kg",
  };
}

function RecyclablePrepCard({
  materialLabel,
  estimatedWeightGram,
}: {
  materialLabel: string;
  estimatedWeightGram: number;
}) {
  const { checklist, priceRange } = useMemo(
    () => getPrepGuidanceForMaterial(materialLabel),
    [materialLabel]
  );
  const [checkedSteps, setCheckedSteps] = useState<boolean[]>(() =>
    checklist.map(() => true)
  );

  const toggleStep = (idx: number) => {
    setCheckedSteps((prev) => prev.map((val, i) => (i === idx ? !val : val)));
  };

  const beratKg = (Math.max(10, estimatedWeightGram) / 1000).toFixed(2);

  return (
    <section
      aria-labelledby="smart-prep-heading"
      className="flex flex-col rounded-3xl border border-white/85 bg-white/88 p-3.5 shadow-lg shadow-emerald-950/6 backdrop-blur-xl sm:p-4 [@media(min-height:860px)]:p-6"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="smart-prep-heading"
              className="text-base font-extrabold tracking-tight text-[#05241B] sm:text-lg"
            >
              Panduan Pra-Olah &amp; Nilai Tukar
            </h2>
            <p className="mt-0.5 text-xs font-medium text-[#1E3A34]/75">
              {materialLabel} (Bisa Daur Ulang / Upcycle)
            </p>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-emerald-200/80 bg-emerald-50/75 text-[#108A65]">
            <Leaf className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>

        <p className="mt-4 text-xs font-bold text-[#05241B]">
          Langkah Persiapan Sebelum Didaur/Setor:
        </p>

        <ul className="mt-2.5 space-y-2.5">
          {checklist.map((stepText, idx) => {
            const isChecked = checkedSteps[idx] ?? true;
            return (
              <li key={stepText}>
                <button
                  type="button"
                  onClick={() => toggleStep(idx)}
                  aria-pressed={isChecked}
                  className="flex w-full cursor-pointer items-center gap-2.5 text-left text-xs text-[#1E3A34] transition-opacity hover:opacity-85 sm:text-[13px]"
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors",
                      isChecked
                        ? "border-[#146C43] bg-emerald-50 text-[#146C43]"
                        : "border-zinc-300 bg-white text-transparent"
                    )}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className={cn(isChecked ? "font-medium" : "text-zinc-500")}>
                    {stepText}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mt-4 rounded-2xl border border-emerald-950/8 bg-[#F2F7F4] p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-[#1E3A34]/80">
            Estimasi Nilai Tukar Bank Sampah DIY:
          </p>
          <p className="tabular-metrics mt-0.5 text-lg font-extrabold tracking-tight text-[#05241B] sm:text-xl">
            {priceRange}
          </p>
        </div>
      </div>

      <div className="mt-3 pt-1">
        <Link
          href={`/peta?jenis=anorganik&item=${encodeURIComponent(materialLabel)}&berat=${beratKg}&autoLocate=true`}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F5132] transition-colors hover:text-[#108A65] hover:underline"
        >
          <span>Atau setor langsung ke Bank Sampah DIY</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

function formatAcceptedStreamsLabel(streams: BankSampahLocation["acceptedStreams"]): string {
  if (streams.length === 0) return "Pemilahan Terpadu";
  const labels = streams.map((s) =>
    s === "organik" ? "Organik" : s === "anorganik" ? "Anorganik" : "Residu"
  );
  return `Menerima ${labels.join(" & ")}`;
}

export function ScanSmartBottomCard({
  mode,
  materialLabel,
  wasteKind = "residu",
  estimatedWeightGram,
  sessionStats,
  locations,
  onSelectQuickSample,
}: ScanSmartBottomCardProps) {
  const [regionTab, setRegionTab] = useState<RegionTab>("all");

  const activeRegionRouting = useMemo(() => {
    const validLocations = locations.filter((l) => l.type !== "tpa_tertutup");
    const withDist = validLocations
      .map((loc) => ({
        loc,
        distKm: calculateDistanceKm(
          BANTUL_ORIGIN_COORDS.lat,
          BANTUL_ORIGIN_COORDS.lng,
          loc.coordinates.lat,
          loc.coordinates.lng
        ),
      }))
      .sort((a, b) => a.distKm - b.distKm);

    const inScope =
      regionTab === "all"
        ? withDist
        : withDist.filter((item) => item.loc.region === regionTab);

    const pool = inScope.length > 0 ? inScope : withDist;

    const fullInScope = pool.find(
      (item) =>
        item.loc.status === "penuh" ||
        Boolean(item.loc.manualClosed) ||
        item.loc.capacityPercent >= 95
    );

    const availablePool = pool.filter(
      (item) =>
        item.loc.status === "tersedia" &&
        !item.loc.manualClosed &&
        item.loc.capacityPercent < 75
    );

    const fallbackOpenPool = pool.filter(
      (item) =>
        item.loc.status !== "penuh" &&
        !item.loc.manualClosed &&
        item.loc.capacityPercent < 95
    );

    const recommended =
      availablePool[0] ??
      fallbackOpenPool[0] ??
      withDist.find((item) => item.loc.status === "tersedia") ??
      pool[0];

    const showFallbackAlert =
      Boolean(fullInScope) &&
      Boolean(recommended) &&
      fullInScope!.loc.id !== recommended!.loc.id;

    return {
      recommended,
      fullAlertLoc: showFallbackAlert ? fullInScope!.loc : null,
      totalInScope: pool.length,
    };
  }, [locations, regionTab]);

  if (mode === "RECYCLABLE") {
    return (
      <RecyclablePrepCard
        key={materialLabel}
        materialLabel={materialLabel}
        estimatedWeightGram={estimatedWeightGram}
      />
    );
  }

  if (mode === "NON_RECYCLABLE") {
    const rec = activeRegionRouting.recommended;
    const alertLoc = activeRegionRouting.fullAlertLoc;

    return (
      <section
        aria-labelledby="smart-diy-dropoff-heading"
        className="flex flex-col rounded-3xl border border-white/85 bg-white/88 p-3.5 shadow-lg shadow-emerald-950/6 backdrop-blur-xl sm:p-4 [@media(min-height:860px)]:p-6"
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <h2
              id="smart-diy-dropoff-heading"
              className="text-base leading-snug font-extrabold tracking-tight text-[#05241B] sm:text-lg"
            >
              Titik Penanganan Terdekat (Se-DIY)
            </h2>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50/75 text-[#108A65]">
              <MapPin className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Filter wilayah penanganan DIY"
            className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]"
          >
            {REGION_TABS.map((tab) => {
              const active = regionTab === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setRegionTab(tab.value)}
                  className={cn(
                    "shrink-0 cursor-pointer rounded-full border px-3 py-1 text-[11px] font-bold transition-all active:scale-[0.98]",
                    active
                      ? "border-[#146C43] bg-[#146C43] text-white shadow-2xs"
                      : "border-zinc-200 bg-white text-[#1E3A34] hover:border-emerald-300 hover:bg-emerald-50/60"
                  )}
                >
                  {tab.shortLabel}
                  {active && tab.value !== "all" ? " (Aktif)" : ""}
                </button>
              );
            })}
          </div>

          {alertLoc && (
            <div className="mt-3 flex items-center gap-2 rounded-2xl border border-amber-300/90 bg-amber-50/90 px-3 py-2 text-[11.5px] font-semibold text-[#92400E]">
              <AlertTriangle
                className="h-4 w-4 shrink-0 text-[#D97706]"
                aria-hidden="true"
              />
              <span className="min-w-0 truncate">
                {alertLoc.name} Penuh ({alertLoc.capacityPercent}%) • Dialihkan
                otomatis
              </span>
            </div>
          )}

          {rec && (
            <div className="mt-3 rounded-2xl border border-emerald-950/10 bg-[#FAFDFC] p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-[#05241B]">
                    {rec.loc.name}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-[11.5px] text-zinc-600">
                    <MapPin
                      className="h-3 w-3 shrink-0 text-zinc-400"
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {rec.loc.district} • {formatDistanceId(rec.distKm)}
                    </span>
                  </p>
                </div>

                <span
                  className={cn(
                    "tabular-metrics shrink-0 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold",
                    rec.loc.status === "tersedia"
                      ? "bg-emerald-100 text-[#0F5132]"
                      : "bg-amber-100 text-[#92400E]"
                  )}
                >
                  {getStatusDisplayLabel(rec.loc.status)} •{" "}
                  {rec.loc.capacityPercent}%
                </span>
              </div>

              <div className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-zinc-600">
                <Users className="h-3.5 w-3.5 shrink-0 text-[#108A65]" />
                <span className="truncate">
                  {formatAcceptedStreamsLabel(rec.loc.acceptedStreams)}
                </span>
              </div>

              <Link
                href={`/peta?target=${rec.loc.id}&jenis=${wasteKind}&autoLocate=true`}
                className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#05241B] px-4 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#0B3B2C] active:scale-[0.98]"
              >
                <span>Buka Rute di Peta</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>

        <p className="mt-3 text-[11px] text-zinc-500">
          Pantauan {DIY_REGIONS.length} kabupaten/kota se-DIY •{" "}
          {activeRegionRouting.totalInScope} fasilitas di filter aktif.
        </p>
      </section>
    );
  }

  const formattedWeight =
    sessionStats.totalWeightGram >= 1000
      ? `${(sessionStats.totalWeightGram / 1000).toFixed(2).replace(".", ",")} kg`
      : `${sessionStats.totalWeightGram} g`;

  return (
    <section
      aria-labelledby="smart-idle-session-heading"
      className="flex flex-col rounded-3xl border border-white/85 bg-white/88 p-3.5 shadow-lg shadow-emerald-950/6 backdrop-blur-xl sm:p-4 [@media(min-height:860px)]:p-6"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="smart-idle-session-heading"
              className="text-[15px] font-extrabold tracking-tight text-[#05241B] sm:text-base [@media(min-height:860px)]:text-lg"
            >
              Ringkasan Sesi &amp; Dampakmu
            </h2>
            <p className="mt-0.5 text-[11.5px] [@media(min-height:860px)]:text-xs text-[#1E3A34]/75">
              Statistik sesi pemindaian aktif • Terhubung se-DIY
            </p>
          </div>
          <span className="flex h-8 w-8 [@media(min-height:860px)]:h-10 [@media(min-height:860px)]:w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200/70 bg-emerald-50/75 text-[#108A65]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <div className="mt-3 [@media(min-height:860px)]:mt-4 grid grid-cols-3 gap-2 [@media(min-height:860px)]:gap-3">
          <div className="rounded-2xl border border-emerald-950/8 bg-[#F4FAF7] p-2 [@media(min-height:860px)]:p-3.5 text-center">
            <Recycle
              className="mx-auto h-3.5 w-3.5 text-[#108A65]"
              aria-hidden="true"
            />
            <p className="tabular-metrics mt-0.5 font-mono text-base [@media(min-height:860px)]:text-xl font-extrabold text-[#05241B]">
              {sessionStats.scanCount}
            </p>
            <p className="text-[10px] font-medium text-zinc-600">Dipindai</p>
          </div>

          <div className="rounded-2xl border border-emerald-950/8 bg-[#F4FAF7] p-2 [@media(min-height:860px)]:p-3.5 text-center">
            <Scale
              className="mx-auto h-3.5 w-3.5 text-[#108A65]"
              aria-hidden="true"
            />
            <p className="tabular-metrics mt-0.5 font-mono text-base [@media(min-height:860px)]:text-xl font-extrabold text-[#05241B]">
              {formattedWeight}
            </p>
            <p className="text-[10px] font-medium text-zinc-600">
              Est. Berat
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-950/8 bg-[#05241B] p-2 [@media(min-height:860px)]:p-3.5 text-center text-white">
            <Sparkles
              className="mx-auto h-3.5 w-3.5 text-emerald-300"
              aria-hidden="true"
            />
            <p className="tabular-metrics mt-0.5 font-mono text-base [@media(min-height:860px)]:text-xl font-extrabold">
              +{sessionStats.totalPoints}
            </p>
            <p className="text-[10px] font-medium text-emerald-100/80">
              Poin Sesi
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3.5 [@media(min-height:860px)]:mt-5 border-t border-zinc-100 pt-3 [@media(min-height:860px)]:pt-4">
        <p className="text-xs [@media(min-height:860px)]:text-[13px] font-bold text-[#05241B]">
          Uji Cepat Tanpa Kamera (Sampel AI):
        </p>
        <div className="mt-2 [@media(min-height:860px)]:mt-3 flex flex-wrap gap-1.5 [@media(min-height:860px)]:gap-2">
          {QUICK_SAMPLES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => onSelectQuickSample(sample.id)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-emerald-950/12 bg-white px-2.5 py-1 [@media(min-height:860px)]:px-3.5 [@media(min-height:860px)]:py-2 text-[11.5px] [@media(min-height:860px)]:text-xs font-semibold text-[#05241B] shadow-2xs transition-all hover:border-[#146C43] hover:bg-emerald-50 active:scale-[0.98]"
            >
              <span>{sample.label}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[9.5px] font-bold",
                  sample.id === "sachet_residu"
                    ? "bg-rose-50 text-[#DC2626]"
                    : "bg-emerald-50 text-[#0F5132]"
                )}
              >
                {sample.badge}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
