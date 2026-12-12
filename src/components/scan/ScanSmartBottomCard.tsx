"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  MapPin,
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
      className="flex flex-col rounded-2xl border border-zinc-200/80 bg-white p-3.5 shadow-xs sm:p-4 [@media(min-height:860px)]:p-6"
    >
      <div>
        <div className="min-w-0">
          <h2
            id="smart-prep-heading"
            className="text-base font-bold tracking-tight text-zinc-900 sm:text-lg"
          >
            Panduan Pra-Olah &amp; Nilai Tukar
          </h2>
          <p className="mt-0.5 text-xs font-medium text-zinc-500">
            {materialLabel} (Bisa Daur Ulang / Upcycle)
          </p>
        </div>

        <p className="mt-4 text-xs font-semibold text-zinc-900">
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
                  className="flex w-full cursor-pointer items-center gap-2.5 text-left text-xs text-zinc-700 transition-opacity hover:opacity-85 sm:text-[13px]"
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors",
                      isChecked
                        ? "border-emerald-700 bg-emerald-700 text-white"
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

        <div className="mt-4 rounded-xl border border-zinc-200/80 bg-zinc-50 p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-zinc-500">
            Estimasi Nilai Tukar Bank Sampah DIY:
          </p>
          <p className="tabular-metrics mt-0.5 text-lg font-bold tracking-tight text-zinc-900 sm:text-xl">
            {priceRange}
          </p>
        </div>
      </div>

      <div className="mt-3 pt-1">
        <Link
          href={`/peta?jenis=anorganik&item=${encodeURIComponent(materialLabel)}&berat=${beratKg}&autoLocate=true`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:text-emerald-800 hover:underline"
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
        className="flex flex-col rounded-2xl border border-zinc-200/80 bg-white p-3.5 shadow-xs sm:p-4 [@media(min-height:860px)]:p-6"
      >
        <div>
          <h2
            id="smart-diy-dropoff-heading"
            className="text-base leading-snug font-bold tracking-tight text-zinc-900 sm:text-lg"
          >
            Titik Penanganan Terdekat (Se-DIY)
          </h2>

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
                    "shrink-0 cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition-colors active:scale-[0.98]",
                    active
                      ? "border-emerald-700 bg-emerald-700 text-white"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-emerald-300 hover:bg-emerald-50/50"
                  )}
                >
                  {tab.shortLabel}
                  {active && tab.value !== "all" ? " (Aktif)" : ""}
                </button>
              );
            })}
          </div>

          {alertLoc && (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50 px-3 py-2 text-[11.5px] font-medium text-zinc-800">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
              <span className="min-w-0 truncate">
                {alertLoc.name} Penuh ({alertLoc.capacityPercent}%) • Dialihkan
                otomatis
              </span>
            </div>
          )}

          {rec && (
            <div className="mt-3 rounded-xl border border-zinc-200/80 bg-zinc-50 p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-zinc-900">
                    {rec.loc.name}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-[11.5px] text-zinc-500">
                    <MapPin
                      className="h-3 w-3 shrink-0 text-zinc-400"
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {rec.loc.district} • {formatDistanceId(rec.distKm)}
                    </span>
                  </p>
                </div>

                <span className="tabular-metrics inline-flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-[10.5px] font-medium text-zinc-700">
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      rec.loc.status === "tersedia"
                        ? "bg-emerald-500"
                        : "bg-amber-500"
                    )}
                  />
                  <span>
                    {getStatusDisplayLabel(rec.loc.status)} •{" "}
                    {rec.loc.capacityPercent}%
                  </span>
                </span>
              </div>

              <div className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-zinc-500">
                <Users className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                <span className="truncate">
                  {formatAcceptedStreamsLabel(rec.loc.acceptedStreams)}
                </span>
              </div>

              <Link
                href={`/peta?target=${rec.loc.id}&jenis=${wasteKind}&autoLocate=true`}
                className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-emerald-700 px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-800 active:scale-[0.98]"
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
    <div className="flex flex-col gap-3">
      <section
        aria-labelledby="smart-idle-session-heading"
        className="flex flex-col rounded-2xl border border-emerald-900/12 bg-white p-3.5 shadow-sm sm:p-4 [@media(min-height:860px)]:p-5"
      >
        <div>
          <h2
            id="smart-idle-session-heading"
            className="text-[15px] font-bold tracking-tight text-zinc-900 sm:text-base [@media(min-height:860px)]:text-lg"
          >
            Ringkasan Sesi &amp; Dampakmu
          </h2>
          <p className="mt-0.5 text-[11.5px] [@media(min-height:860px)]:text-xs text-zinc-500">
            Statistik sesi pemindaian aktif • Terhubung se-DIY
          </p>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 [@media(min-height:860px)]:mt-4">
          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/75 px-2 py-2.5 text-center [@media(min-height:860px)]:py-3">
            <p className="tabular-metrics font-mono text-lg font-bold text-zinc-900 [@media(min-height:860px)]:text-xl">
              {sessionStats.scanCount}
            </p>
            <p className="mt-0.5 text-[10.5px] font-medium text-emerald-900/75">Di-scan</p>
          </div>

          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/75 px-2 py-2.5 text-center [@media(min-height:860px)]:py-3">
            <p className="tabular-metrics font-mono text-lg font-bold text-zinc-900 [@media(min-height:860px)]:text-xl">
              {formattedWeight}
            </p>
            <p className="mt-0.5 text-[10.5px] font-medium text-emerald-900/75">
              Est. Berat
            </p>
          </div>

          <div className="rounded-xl bg-[#0F5132] px-2 py-2.5 text-center text-white shadow-xs [@media(min-height:860px)]:py-3">
            <p className="tabular-metrics font-mono text-lg font-bold text-emerald-300 [@media(min-height:860px)]:text-xl">
              +{sessionStats.totalPoints}
            </p>
            <p className="mt-0.5 text-[10.5px] font-medium text-emerald-100/90">
              Poin Hijau
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-emerald-900/12 bg-white p-3.5 shadow-sm sm:p-4">
        <p className="text-xs [@media(min-height:860px)]:text-[13px] font-bold text-zinc-900">
          Uji Cepat Sampel AI
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5 [@media(min-height:860px)]:mt-2.5 [@media(min-height:860px)]:gap-2">
          {QUICK_SAMPLES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => onSelectQuickSample(sample.id)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-2.5 py-1 [@media(min-height:860px)]:px-3 [@media(min-height:860px)]:py-1.5 text-[11.5px] [@media(min-height:860px)]:text-xs font-medium text-zinc-700 shadow-2xs transition-colors hover:border-emerald-300 hover:bg-emerald-50/50 active:scale-[0.98]"
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 shrink-0 rounded-full",
                  sample.id === "sachet_residu"
                    ? "bg-rose-500"
                    : "bg-emerald-500"
                )}
              />
              <span>{sample.label}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
