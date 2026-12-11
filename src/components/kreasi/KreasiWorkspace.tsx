"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { CheckCircle2, Heart, Plus, Search } from "lucide-react";
import { CraftArtworkVisual } from "@/components/kreasi/CraftArtworkVisual";
import { UploadCraftModal } from "@/components/kreasi/UploadCraftModal";
import { MascotCapsule } from "@/components/shared/MascotCapsule";
import { useAppState } from "@/context/AppStateContext";
import {
  UPCYCLE_QUICK_CHIPS,
  matchUpcyclePreset,
} from "@/lib/data/upcycle-tutorials";
import type {
  KreasiArtwork,
  KreasiWasteType,
  UpcycleModelPreset,
  UpcycleTutorialPlan,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const UpcycleTutorial3D = dynamic(
  () =>
    import("@/components/kreasi/UpcycleTutorial3D").then(
      (mod) => mod.UpcycleTutorial3D
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[450px] w-full items-center justify-center rounded-3xl border border-emerald-400/20 bg-[#062219] text-xs font-medium text-emerald-200/80 shadow-2xl sm:h-[520px] lg:h-[600px]">
        Menyiapkan Studio Rakit 3D Interaktif...
      </div>
    ),
  }
);

const Gallery3DScene = dynamic(
  () =>
    import("@/components/kreasi/Gallery3DScene").then(
      (mod) => mod.Gallery3DScene
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[520px] w-full items-center justify-center rounded-3xl border border-white/70 bg-white/45 text-xs font-medium text-[#1E3A34] backdrop-blur-xl sm:h-[600px]">
        Menyiapkan Ruang Pameran Virtual 3D...
      </div>
    ),
  }
);

type KreasiTab = "olah3d" | "pameran3d" | "galeri";

function isQuickChipSelected(
  chipId: string,
  preset: UpcycleModelPreset
): boolean {
  if (preset === "pet_hydroponic") return chipId === "Botol PET";
  if (preset === "cardboard_organizer") return chipId === "Kardus Bekas";
  if (preset === "tin_can_craft") return chipId === "Kaleng Bekas";
  if (preset === "ecobrick_module") return chipId === "Kemasan Saset";
  return false;
}

export function KreasiWorkspace() {
  const {
    artworks,
    appreciateArtwork,
    addArtwork,
    lastScannedMaterials,
    recordTutorialCompletion,
  } = useAppState();

  const [activeTab, setActiveTab] = useState<KreasiTab>("olah3d");

  // Studio Rakit 3D states
  const [materialQuery, setMaterialQuery] = useState<string>("");
  const [tutorialPlan, setTutorialPlan] = useState<UpcycleTutorialPlan>(() =>
    matchUpcyclePreset("", lastScannedMaterials)
  );
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [tutorialClaimed, setTutorialClaimed] = useState<boolean>(false);

  // Pameran Virtual + Galeri Warga states
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [gallerySearch, setGallerySearch] = useState<string>("");
  const [isUploadOpen, setIsUploadOpen] = useState<boolean>(false);
  const [uploadPrefill, setUploadPrefill] = useState<{
    title?: string;
    wasteType?: KreasiWasteType;
  }>({});
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const runUpcycleAutoMatch = useCallback(
    async (queryText: string, scanned: string[]) => {
      setActiveStepIndex(0);
      setTutorialClaimed(false);

      try {
        const res = await fetch("/api/upcycle", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            materialsQuery: queryText,
            scannedItems: scanned,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as UpcycleTutorialPlan;
          setTutorialPlan(data);
        } else {
          setTutorialPlan(matchUpcyclePreset(queryText, scanned));
        }
      } catch {
        setTutorialPlan(matchUpcyclePreset(queryText, scanned));
      }
    },
    []
  );

  // Automatically sync AI Auto-Match when lastScannedMaterials updates from /scan
  useEffect(() => {
    if (lastScannedMaterials.length > 0 && !materialQuery.trim()) {
      const t = setTimeout(() => {
        void runUpcycleAutoMatch("", lastScannedMaterials);
      }, 0);
      return () => clearTimeout(t);
    }
  }, [lastScannedMaterials, materialQuery, runUpcycleAutoMatch]);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 4500);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const handleQuickChip = (chipId: string) => {
    setMaterialQuery(chipId);
    setActiveStepIndex(0);
    setTutorialClaimed(false);
    setTutorialPlan(matchUpcyclePreset(chipId, []));
  };

  const handleCompleteTutorial = () => {
    if (tutorialClaimed) return;
    recordTutorialCompletion(
      tutorialPlan.project_title,
      tutorialPlan.saved_weight_kg,
      tutorialPlan.bonus_points
    );
    setTutorialClaimed(true);
    setToastMsg(
      `Selamat! +${tutorialPlan.bonus_points} Poin Hijau dari proyek "${tutorialPlan.project_title}" masuk ke Dashboard!`
    );
  };

  const handleUploadSubmit = (
    payload: Omit<KreasiArtwork, "id" | "appreciationPoints">
  ) => {
    addArtwork(payload);
    setFocusedIndex(0);
    setActiveTab("pameran3d");
    setToastMsg(
      `Karya "${payload.title}" ditayangkan ke Pameran Virtual (+25 Poin Hijau)!`
    );
  };

  const filteredArtworks = useMemo(() => {
    const q = gallerySearch.trim().toLowerCase();
    if (!q) return artworks;
    return artworks.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.creator.toLowerCase().includes(q) ||
        a.wasteType.toLowerCase().includes(q) ||
        a.schoolOrClass.toLowerCase().includes(q)
    );
  }, [artworks, gallerySearch]);

  const activeStep =
    tutorialPlan.steps[activeStepIndex] ?? tutorialPlan.steps[0];
  const detectedMaterialLabel =
    tutorialPlan.matched_materials[0] ?? "Botol PET 600ml";

  return (
    <div className="mx-auto w-full max-w-[1380px] space-y-5 px-4 sm:px-6">
      {/* Minimalist Clean Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <h1 className="text-3xl font-extrabold tracking-[-0.035em] text-[#0B1F18] sm:text-4xl">
          Studio Kreasi 3D Daur Ulang
        </h1>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          {/* Frosted Glass 3-Tab Switcher */}
          <div
            role="tablist"
            aria-label="Navigasi Studio Kreasi"
            className="inline-flex flex-wrap items-center rounded-full border border-white/75 bg-white/45 p-1 shadow-sm backdrop-blur-xl"
          >
            {(
              [
                { value: "olah3d", label: "Studio Rakit 3D" },
                { value: "pameran3d", label: "Pameran Virtual" },
                { value: "galeri", label: "Galeri Warga" },
              ] as const
            ).map((tab) => {
              const isActive = activeTab === tab.value;
              return (
                <button
                  key={tab.value}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.value)}
                  className={cn(
                    "relative inline-flex cursor-pointer items-center rounded-full px-4 py-1.5 text-xs whitespace-nowrap transition-colors active:scale-[0.98]",
                    isActive
                      ? "font-semibold text-[#0F5132]"
                      : "font-medium text-[#1E3A34]/80 hover:text-[#0B1F18]"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="kreasiMainTab"
                      transition={{
                        type: "spring",
                        stiffness: 400,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-full bg-white/95 shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              setUploadPrefill({
                title: tutorialPlan.project_title,
                wasteType:
                  tutorialPlan.model_preset === "cardboard_organizer"
                    ? "Kardus"
                    : tutorialPlan.model_preset === "ecobrick_module"
                      ? "Plastik Kemasan"
                      : "Botol PET",
              });
              setIsUploadOpen(true);
            }}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#146C43] px-5 text-xs font-semibold whitespace-nowrap text-white shadow-md shadow-emerald-950/15 transition-all hover:bg-[#0F5132] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Unggah Karya</span>
          </button>
        </div>
      </div>

      {toastMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-white/80 bg-white/75 px-4 py-2.5 text-xs font-semibold text-[#0F5132] shadow-md backdrop-blur-xl"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* TAB 1: STUDIO RAKIT 3D (Dark Obsidian-Emerald Viewport + Glass Right Column) */}
      {activeTab === "olah3d" && (
        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* Left Column: Dark Exploded-View 3D Viewport */}
          <div className="min-w-0 lg:col-span-7">
            <UpcycleTutorial3D
              projectTitle={tutorialPlan.project_title}
              modelPreset={tutorialPlan.model_preset}
              activeStepIndex={activeStepIndex}
              activeStepTitle={activeStep?.title}
              activeHighlightPart={activeStep?.highlight_part}
            />
          </div>

          {/* Right Column: Material Selector + Glass Steps Panel + MascotCapsule */}
          <div className="flex min-w-0 flex-col gap-4 lg:col-span-5">
            {/* Compact Glass Material Selector */}
            <div className="rounded-2xl border border-white/70 bg-white/45 p-4 shadow-lg shadow-emerald-950/5 backdrop-blur-xl">
              <p className="text-sm text-[#1E3A34]">
                Bahan Terdeteksi:{" "}
                <strong className="font-bold text-[#0B1F18]">
                  {detectedMaterialLabel}
                </strong>
              </p>

              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-medium text-[#1E3A34]/75">
                  Pilih Cepat:
                </span>
                {UPCYCLE_QUICK_CHIPS.map((chip) => {
                  const selected = isQuickChipSelected(
                    chip.id,
                    tutorialPlan.model_preset
                  );
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => handleQuickChip(chip.id)}
                      className={cn(
                        "cursor-pointer rounded-full border px-3.5 py-1 text-xs font-semibold transition-all active:scale-[0.98]",
                        selected
                          ? "border-emerald-400/80 bg-white/95 text-[#0F5132] shadow-xs"
                          : "border-white/75 bg-white/55 text-[#1E3A34] hover:bg-white/80"
                      )}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Glass Steps Panel + Bottom Claim CTA + Floating MascotCapsule */}
            <div className="relative flex flex-1 flex-col justify-between rounded-3xl border border-white/75 bg-white/45 p-5 shadow-xl shadow-emerald-950/8 backdrop-blur-xl">
              <div className="space-y-3">
                {tutorialPlan.steps.slice(0, 3).map((step, idx) => {
                  const isActive = idx === activeStepIndex;
                  return (
                    <button
                      key={step.step_number}
                      type="button"
                      onClick={() => setActiveStepIndex(idx)}
                      className={cn(
                        "w-full cursor-pointer rounded-2xl border p-4 text-left transition-all duration-200 active:scale-[0.99]",
                        isActive
                          ? "border-emerald-500/75 bg-gradient-to-br from-[#A7F3D0]/70 via-[#D1FAE5]/60 to-white/65 shadow-md shadow-emerald-900/10 ring-1 ring-emerald-400/30"
                          : "border-white/75 bg-white/55 hover:border-white hover:bg-white/75"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[15px] font-bold tracking-tight text-[#0B1F18]">
                          0{step.step_number}. {step.title}
                        </p>
                        {isActive && (
                          <span className="shrink-0 rounded-full bg-[#146C43] px-2.5 py-0.5 text-[10.5px] font-semibold text-white shadow-xs">
                            Sorot 3D
                          </span>
                        )}
                      </div>

                      <p className="mt-1.5 text-xs leading-relaxed text-[#1E3A34]/85">
                        {step.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Claim Green Points CTA */}
              <div className="mt-5 pt-2 sm:pr-20">
                <button
                  type="button"
                  disabled={tutorialClaimed}
                  onClick={handleCompleteTutorial}
                  className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#146C43] px-5 text-xs font-semibold text-white shadow-lg shadow-emerald-950/20 transition-all hover:bg-[#0F5132] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-white/60 disabled:text-emerald-900/60"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {tutorialClaimed
                      ? "Selesai & Poin Sudah Diklaim"
                      : `Selesai & Klaim +${tutorialPlan.bonus_points} Poin Hijau`}
                  </span>
                </button>
              </div>

              {/* Floating MascotCapsule at Bottom-Right */}
              <div className="pointer-events-none absolute -right-3 -bottom-5 z-20 hidden drop-shadow-[0_14px_20px_rgba(6,78,59,0.22)] sm:block">
                <MascotCapsule size="md" status="scan" animate />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PAMERAN VIRTUAL */}
      {activeTab === "pameran3d" && (
        <Gallery3DScene
          artworks={artworks}
          focusedIndex={focusedIndex}
          onSelectIndex={setFocusedIndex}
          onAppreciate={(id) => {
            appreciateArtwork(id);
            setToastMsg("+5 Poin Apresiasi tercatat di Dashboard!");
          }}
          onFallbackToGrid={() => setActiveTab("galeri")}
        />
      )}

      {/* TAB 3: GALERI WARGA */}
      {activeTab === "galeri" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/75 bg-white/55 p-3.5 shadow-sm backdrop-blur-xl">
            <div className="relative min-w-0 flex-1 sm:max-w-sm">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#1E3A34]/60"
                aria-hidden="true"
              />
              <input
                type="text"
                value={gallerySearch}
                onChange={(e) => setGallerySearch(e.target.value)}
                placeholder="Cari karya, sekolah, atau jenis sampah..."
                className="h-9 w-full rounded-full border border-white/80 bg-white/75 pr-3 pl-9 text-xs text-[#0B1F18] placeholder:text-zinc-500 focus:border-[#146C43] focus:outline-none"
              />
            </div>
            <span className="tabular-metrics font-mono text-xs font-semibold text-[#1E3A34]">
              {filteredArtworks.length} Karya Terpajang
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredArtworks.map((art) => (
              <article
                key={art.id}
                className="flex min-w-0 flex-col justify-between rounded-3xl border border-white/75 bg-white/55 p-5 shadow-lg shadow-emerald-950/5 backdrop-blur-xl transition-all hover:bg-white/75"
              >
                <div>
                  <div className="h-44 w-full overflow-hidden rounded-2xl border border-white/80 bg-white/70">
                    <CraftArtworkVisual artwork={art} />
                  </div>

                  <div className="mt-4 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-block rounded-full border border-emerald-200/80 bg-emerald-50/90 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#0F5132]">
                        {art.wasteType}
                      </span>
                      <h2 className="mt-2 truncate text-base font-bold text-[#0B1F18]">
                        {art.title}
                      </h2>
                      <p className="truncate text-xs text-[#1E3A34]/75">
                        {art.creator} • {art.schoolOrClass}
                      </p>
                    </div>
                    <span className="tabular-metrics shrink-0 rounded-full bg-emerald-100/90 px-2.5 py-1 text-xs font-bold text-[#0F5132]">
                      {art.savedKg} kg
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/70 pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("olah3d");
                      handleQuickChip(
                        art.wasteType === "Kardus"
                          ? "Kardus Bekas"
                          : art.wasteType === "Plastik Kemasan"
                            ? "Kemasan Saset"
                            : "Botol PET"
                      );
                    }}
                    className="cursor-pointer text-xs font-semibold text-[#1E3A34] hover:text-[#0F5132]"
                  >
                    Buka di Studio Rakit 3D
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      appreciateArtwork(art.id);
                      setToastMsg(`+5 Poin Apresiasi untuk "${art.title}"!`);
                    }}
                    disabled={art.appreciatedByUser}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                      art.appreciatedByUser
                        ? "border-emerald-300 bg-emerald-50 text-[#0F5132]"
                        : "border-white/85 bg-white/80 text-[#0B1F18] hover:border-emerald-300 hover:bg-emerald-50 hover:text-[#0F5132]"
                    )}
                  >
                    <Heart
                      className={cn(
                        "h-3.5 w-3.5",
                        art.appreciatedByUser && "fill-[#0F5132] text-[#0F5132]"
                      )}
                      aria-hidden="true"
                    />
                    <span>
                      {art.appreciatedByUser
                        ? `Diapresiasi (${art.appreciationPoints})`
                        : `+5 Poin Apresiasi`}
                    </span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      <UploadCraftModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onSubmitArtwork={handleUploadSubmit}
        initialTitle={uploadPrefill.title}
        initialWasteType={uploadPrefill.wasteType}
      />
    </div>
  );
}
