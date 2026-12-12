"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clock,
  MessageCircle,
  Pencil,
  SlidersHorizontal,
  Wrench,
} from "lucide-react";
import type {
  RecommendUpcycleResponse,
  UpcycleRecommendation,
} from "@/lib/types";
import { cn } from "@/lib/utils";

export type SelectiveUiState =
  | "IDLE"
  | "SELECTING_TOOLS"
  | "LOADING_AI"
  | "SHOWING_RESULTS";

const FUNCTION_CATEGORIES = [
  "Semua Fungsi",
  "Hiasan & Dekorasi",
  "Alat Fungsional",
  "Kebun & Hidroponik",
  "Kriya & Edukasi",
] as const;

const HOME_TOOLS = [
  "Gunting",
  "Cutter",
  "Lem Tembak / Lem",
  "Cat / Spidol",
  "Tali / Pita",
  "Lampu LED Kecil",
  "Kardus Bekas",
] as const;

interface SelectiveUpcyclePanelProps {
  uiState: SelectiveUiState;
  isCameraActive: boolean;
  detectedObject: string;
  estimatedWeightGram: number;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  availableTools: string[];
  onToggleTool: (tool: string) => void;
  customNotes: string;
  onChangeNotes: (notes: string) => void;
  onSubmitRecommend: (skipFilter: boolean) => void;
  onEditFilter: () => void;
  response: RecommendUpcycleResponse | null;
  onSelectRecommendation: (rec: UpcycleRecommendation) => void;
}

export function SelectiveUpcyclePanel({
  uiState,
  isCameraActive,
  detectedObject,
  estimatedWeightGram,
  selectedCategory,
  onSelectCategory,
  availableTools,
  onToggleTool,
  customNotes,
  onChangeNotes,
  onSubmitRecommend,
  onEditFilter,
  response,
  onSelectRecommendation,
}: SelectiveUpcyclePanelProps) {
  if (uiState === "IDLE") {
    return (
      <section
        aria-labelledby="selective-idle-heading"
        className="rounded-2xl border border-emerald-900/10 bg-white p-3.5 shadow-xs sm:px-5 sm:py-3.5 [@media(min-height:860px)]:px-6 [@media(min-height:860px)]:py-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/80 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
            <MessageCircle className="h-3 w-3 text-emerald-700" aria-hidden="true" />
            <span>Konsultasi Riva AI Selektif</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-zinc-600">
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                isCameraActive ? "animate-pulse bg-emerald-500" : "bg-zinc-400"
              )}
            />
            <span>
              {isCameraActive
                ? "Kamera aktif — arahkan sampah ke lensa"
                : "Siaga menunggu objek terkunci"}
            </span>
          </span>
        </div>

        <h2
          id="selective-idle-heading"
          className="mt-2 [@media(min-height:860px)]:mt-3 text-[15px] font-bold tracking-tight text-zinc-900 sm:text-base [@media(min-height:860px)]:text-lg"
        >
          Rekomendasi Karya Daur Ulang Sesuai Alatmu
        </h2>
        <p className="mt-0.5 [@media(min-height:860px)]:mt-1.5 text-xs [@media(min-height:860px)]:text-[13.5px] leading-snug [@media(min-height:860px)]:leading-relaxed text-zinc-500">
          Setelah sampah terkunci oleh kamera atau sampel, Riva AI akan
          mencocokkan tujuan fungsi dan alat yang kamu miliki di rumah agar
          panduan rakit 3D langsung aplikatif.
        </p>
      </section>
    );
  }

  if (uiState === "SELECTING_TOOLS") {
    return (
      <section
        aria-labelledby="selective-consult-heading"
        className="rounded-2xl border border-emerald-900/10 bg-white p-4 shadow-xs sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="selective-consult-heading"
            className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-zinc-900 sm:text-lg"
          >
            <MessageCircle className="h-4.5 w-4.5 text-emerald-700" aria-hidden="true" />
            <span>Konsultasi Riva AI Selektif</span>
          </h2>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-900">
              {detectedObject}
            </span>
            <span className="tabular-metrics rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 font-mono text-[11px] font-medium text-zinc-600">
              ±{estimatedWeightGram} g
            </span>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-3 rounded-xl border border-emerald-900/10 bg-emerald-50/40 p-3 sm:p-3.5">
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-emerald-200/80 bg-white p-0.5 sm:h-11 sm:w-11">
            <Image
              src="/images/mascot-wakeup-on.png"
              alt="Riva AI"
              width={44}
              height={44}
              loading="lazy"
              decoding="async"
              sizes="44px"
              draggable={false}
              className="h-full w-full object-contain select-none"
            />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-zinc-900">Riva AI</p>
            <p className="mt-0.5 text-xs leading-snug text-zinc-600 sm:text-[13px]">
              <strong className="text-zinc-900">{detectedObject}</strong> terdeteksi.
              Pilih fungsi karya &amp; alat yang tersedia di rumah untuk menyaring
              rekomendasi yang relevan.
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-3.5">
          <div>
            <p className="text-xs font-semibold text-zinc-900">
              1. Pilih Fungsi Karya (Mau bikin apa?)
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5 sm:gap-2">
              {FUNCTION_CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => onSelectCategory(cat)}
                    className={cn(
                      "inline-flex cursor-pointer items-center rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors active:scale-[0.98] sm:px-3.5",
                      active
                        ? "border-emerald-700 bg-emerald-700 font-semibold text-white"
                        : "border-zinc-200 bg-white text-zinc-700 hover:border-emerald-300 hover:bg-emerald-50/40"
                    )}
                  >
                    <span>{cat}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-zinc-900">
              2. Alat &amp; Bahan di Rumah (Multi-pilih)
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5 sm:gap-2">
              {HOME_TOOLS.map((tool) => {
                const selected = availableTools.includes(tool);
                return (
                  <button
                    key={tool}
                    type="button"
                    onClick={() => onToggleTool(tool)}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors active:scale-[0.98] sm:px-3.5",
                      selected
                        ? "border-emerald-300 bg-emerald-50/90 font-semibold text-emerald-900"
                        : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-4 w-4 items-center justify-center rounded border text-white",
                        selected
                          ? "border-emerald-700 bg-emerald-700"
                          : "border-zinc-300 bg-white text-transparent"
                      )}
                    >
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                    <span>{tool}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative">
            <label htmlFor="selective-notes-input" className="sr-only">
              Tambahkan catatan alat atau bahan lain
            </label>
            <input
              id="selective-notes-input"
              type="text"
              value={customNotes}
              onChange={(e) => onChangeNotes(e.target.value)}
              placeholder="Tambahkan catatan alat/bahan lain... (contoh: ada kardus bekas, 2 botol 600ml)"
              className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 pr-10 pl-4 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-700 focus:bg-white focus:outline-none sm:text-[13px]"
            />
            <Pencil
              className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400"
              aria-hidden="true"
            />
          </div>

          <div className="flex flex-col gap-2.5 pt-0.5 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => onSubmitRecommend(false)}
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full bg-emerald-700 px-5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-800 active:scale-[0.98] sm:h-11 sm:px-6 sm:text-sm"
            >
              <span>Sesuaikan Ide Karya</span>
            </button>

            <button
              type="button"
              onClick={() => onSubmitRecommend(true)}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-zinc-200 bg-white px-5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 active:scale-[0.98] sm:h-11 sm:text-sm"
            >
              Lewati &amp; Lihat Semua Ide
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (uiState === "LOADING_AI") {
    return (
      <section
        aria-live="polite"
        className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="flex items-center gap-3 rounded-xl border border-zinc-200/80 bg-zinc-50 px-4 py-3">
          <span className="h-2.5 w-2.5 shrink-0 animate-ping rounded-full bg-emerald-600" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-zinc-900 sm:text-sm">
              Riva AI sedang menyaring ide karya terbaik untuk{" "}
              <span className="text-emerald-700">{detectedObject}</span>...
            </p>
            <p className="truncate text-[11px] text-zinc-500">
              Fungsi: {selectedCategory} • Alat:{" "}
              {availableTools.length > 0
                ? availableTools.join(", ")
                : "Teknik lipat & selip tanpa lem"}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="animate-pulse space-y-3 rounded-xl border border-zinc-200/80 bg-zinc-50 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="h-5 w-24 rounded-full bg-zinc-200" />
                <div className="h-5 w-16 rounded-full bg-zinc-200" />
              </div>
              <div className="h-4 w-3/4 rounded-md bg-zinc-200" />
              <div className="h-3 w-full rounded-md bg-zinc-100" />
              <div className="flex items-center justify-between pt-2">
                <div className="h-3 w-16 rounded-md bg-zinc-200" />
                <div className="h-4 w-20 rounded-md bg-zinc-200" />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  const recommendations = response?.recommendations ?? [];

  return (
    <section
      aria-labelledby="selective-results-heading"
      className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-200/80 bg-zinc-50 p-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
            <span>Rekomendasi Selektif Riva AI • {detectedObject}</span>
          </p>
          <p
            id="selective-results-heading"
            className="mt-1 text-xs leading-relaxed font-medium text-zinc-900 sm:text-[13px]"
          >
            {response?.riva_summary}
          </p>
        </div>

        <button
          type="button"
          onClick={onEditFilter}
          className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3.5 text-xs font-medium text-zinc-700 shadow-2xs transition-colors hover:bg-zinc-50 active:scale-[0.98]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
          <span>Ubah Alat / Fungsi</span>
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {recommendations.map((rec) => (
          <div
            key={rec.id}
            className="group flex flex-col justify-between rounded-xl border border-zinc-200/80 bg-white p-4 shadow-2xs transition-colors hover:border-zinc-300"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-[10.5px] font-medium text-zinc-700">
                    {rec.kategori}
                  </span>
                  <span className="rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-[10px] font-medium text-zinc-600">
                    {rec.badge_kecocokan}
                  </span>
                </div>
                <span className="tabular-metrics rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-emerald-700">
                  +{rec.poin_hijau} Poin
                </span>
              </div>

              <h3 className="mt-2.5 text-sm font-bold text-zinc-900">
                {rec.judul}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-500">
                {rec.deskripsi}
              </p>

              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <Wrench
                  className="h-3 w-3 shrink-0 text-zinc-400"
                  aria-hidden="true"
                />
                {rec.alat_terpakai.map((tool) => (
                  <span
                    key={tool}
                    className="rounded-full border border-zinc-200/80 bg-zinc-50 px-2 py-0.5 text-[10px] font-medium text-zinc-600"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-3.5 flex items-center justify-between border-t border-zinc-100 pt-2.5 text-[11px]">
              <span className="inline-flex items-center gap-1 font-medium text-zinc-500">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{rec.estimasi_waktu}</span>
              </span>

              <button
                type="button"
                onClick={() => onSelectRecommendation(rec)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-emerald-700 px-3 py-1 font-semibold text-white transition-colors hover:bg-emerald-800 active:scale-[0.98]"
              >
                <span>Rakit 3D</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 border-t border-zinc-100 pt-3 text-center sm:text-left">
        <Link
          href={`/peta?jenis=anorganik&item=${encodeURIComponent(detectedObject)}&berat=${estimatedWeightGram}&autoLocate=true`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
        >
          <span>
            Tidak ingin merakit? Langsung setor ke Bank Sampah di Peta →
          </span>
        </Link>
      </div>
    </section>
  );
}
