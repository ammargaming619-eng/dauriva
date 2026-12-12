"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Box,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Plus,
  Sparkles,
  Sprout,
} from "lucide-react";
import { useAppState } from "@/context/AppStateContext";
import {
  CRAFT_SESSION_KEY,
  generateLocalCraftGuide,
  getCraftIdeasForMaterial,
} from "@/lib/data/craft-ideas";
import type {
  BaseModelSlug,
  CraftIdeaCategory,
  GeneratedCraftGuide,
  SelectedCraftSession,
  UpcycleModelPreset,
  UpcycleRecommendation,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const StudioAssembly3D = dynamic(
  () =>
    import("@/components/studio/StudioAssembly3D").then(
      (mod) => mod.StudioAssembly3D
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[340px] w-full items-center justify-center rounded-3xl border border-emerald-400/20 bg-[#05241B] text-xs font-medium text-emerald-200/85 shadow-2xl sm:h-[420px] lg:h-full">
        Menyiapkan Panggung 3D Bongkar-Pasang...
      </div>
    ),
  }
);

const QUICK_STUDIO_MATERIALS = [
  "Botol Plastik PET",
  "Kardus Bekas Kering",
  "Kaleng Aluminium",
  "Botol Kaca Bening",
] as const;

function parseMinutes(raw: string): number {
  const match = raw.match(/\d+/);
  if (!match?.[0]) return 15;
  const parsed = Number.parseInt(match[0], 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 15;
}

function mapCategoryLabelToKey(label: string): CraftIdeaCategory {
  const lower = label.toLowerCase();
  if (lower.includes("kebun") || lower.includes("hidroponik")) return "kebun";
  if (lower.includes("hiasan") || lower.includes("dekorasi")) return "dekorasi";
  if (lower.includes("kriya") || lower.includes("edukasi")) return "kriya";
  return "fungsional";
}

function mapSlugToPreset(slug: BaseModelSlug): UpcycleModelPreset {
  if (slug === "botol-hidroponik") return "pet_hydroponic";
  if (slug === "kardus-stand" || slug === "botol-organizer") {
    return "cardboard_organizer";
  }
  if (slug === "kaleng-dekorasi") return "tin_can_craft";
  if (slug === "botol-lampu-faset") return "ecobrick_module";
  return "pet_hydroponic";
}

function mapPresetToDefaultSlug(preset: UpcycleModelPreset): BaseModelSlug {
  if (preset === "cardboard_organizer") return "kardus-stand";
  if (preset === "tin_can_craft") return "kaleng-dekorasi";
  if (preset === "ecobrick_module") return "botol-lampu-faset";
  return "botol-hidroponik";
}

function buildGuideFromSession(
  saved: Partial<SelectedCraftSession>
): GeneratedCraftGuide | null {
  if (!saved.customSteps || saved.customSteps.length === 0) return null;

  const baseModelSlug =
    saved.baseModelSlug ??
    mapPresetToDefaultSlug(saved.modelPreset ?? "pet_hydroponic");

  return {
    source: "gemini",
    craftTitle: saved.craftTitle?.trim() || "Karya Daur Ulang Pilihan Riva",
    material: saved.material?.trim() || "Botol Plastik PET",
    category: saved.category ?? "fungsional",
    categoryLabel: saved.categoryLabel?.trim() || "Alat Fungsional",
    difficulty: saved.difficulty ?? "Mudah",
    estimatedMinutes: saved.estimatedMinutes ?? 15,
    bonusPoints: saved.bonusPoints ?? 40,
    savedWeightKg: 0.45,
    modelPreset: saved.modelPreset ?? mapSlugToPreset(baseModelSlug),
    baseModelSlug,
    visualVariant: saved.visualVariant,
    matchBadge: saved.matchBadge,
    customNotes: saved.customNotes,
    toolsAndMaterials:
      saved.usedTools && saved.usedTools.length > 0
        ? saved.usedTools
        : ["Gunting"],
    steps: saved.customSteps.map((st, idx) => ({
      stepNumber: st.step_number || idx + 1,
      title: st.title,
      description: st.instruction,
      toolTip: st.tool_tip,
      highlightPart: st.focus_part || "mid",
    })),
  };
}

function buildGuideFromRecommendation(
  rec: UpcycleRecommendation,
  material: string,
  customNotes?: string
): GeneratedCraftGuide {
  const baseSlug = rec.base_model_slug;
  return {
    source: "gemini",
    craftTitle: rec.judul,
    material,
    category: mapCategoryLabelToKey(rec.kategori),
    categoryLabel: rec.kategori,
    difficulty: "Mudah",
    estimatedMinutes: parseMinutes(rec.estimasi_waktu),
    bonusPoints: rec.poin_hijau,
    savedWeightKg: 0.45,
    modelPreset: mapSlugToPreset(baseSlug),
    baseModelSlug: baseSlug,
    visualVariant: rec.visual_variant,
    matchBadge: rec.badge_kecocokan,
    customNotes,
    toolsAndMaterials:
      rec.alat_terpakai.length > 0 ? rec.alat_terpakai : ["Gunting"],
    steps: rec.steps.map((st, idx) => ({
      stepNumber: st.step_number || idx + 1,
      title: st.title,
      description: st.instruction,
      toolTip: st.tool_tip,
      highlightPart: st.focus_part || "mid",
    })),
  };
}

export function StudioWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { recordTutorialCompletion, upcycleContext } = useAppState();

  const paramMaterial = searchParams.get("material");
  const paramCategory = searchParams.get("kategori") as CraftIdeaCategory | null;
  const paramTitle = searchParams.get("judul");
  const paramSlug = searchParams.get("slug") as BaseModelSlug | null;

  const [guide, setGuide] = useState<GeneratedCraftGuide>(() => {
    const local = generateLocalCraftGuide({
      material: paramMaterial ?? undefined,
      category: paramCategory ?? undefined,
      craftTitle: paramTitle ?? undefined,
    });
    return {
      ...local,
      baseModelSlug: paramSlug ?? mapPresetToDefaultSlug(local.modelPreset),
    };
  });
  const [activeStep, setActiveStep] = useState<number>(1);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [pointsClaimed, setPointsClaimed] = useState<boolean>(false);

  const loadGuideFromBackend = useCallback(
    async (input: {
      material?: string;
      category?: string;
      craftTitle?: string;
    }) => {
      const localBaseline = generateLocalCraftGuide(input);
      setGuide({
        ...localBaseline,
        baseModelSlug: mapPresetToDefaultSlug(localBaseline.modelPreset),
      });
      setActiveStep(1);
      setPointsClaimed(false);
      setIsGenerating(true);

      try {
        const res = await fetch("/api/generate-craft", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (res.ok) {
          const data = (await res.json()) as GeneratedCraftGuide;
          setGuide({
            ...data,
            baseModelSlug:
              data.baseModelSlug ?? mapPresetToDefaultSlug(data.modelPreset),
          });
        }
      } catch {
        // Keep clean local offline fallback
      } finally {
        setIsGenerating(false);
      }
    },
    []
  );

  useEffect(() => {
    const t = setTimeout(() => {
      const selectedRec = upcycleContext?.selectedRecommendation;
      if (
        selectedRec &&
        (!paramTitle ||
          selectedRec.judul.toLowerCase() === paramTitle.trim().toLowerCase())
      ) {
        setGuide(
          buildGuideFromRecommendation(
            selectedRec,
            paramMaterial ?? upcycleContext.detectedObject,
            upcycleContext.customNotes
          )
        );
        setActiveStep(1);
        setPointsClaimed(false);
        return;
      }

      try {
        const raw = window.sessionStorage.getItem(CRAFT_SESSION_KEY);
        if (raw) {
          const saved = JSON.parse(raw) as Partial<SelectedCraftSession>;
          const matchesTitle =
            !paramTitle ||
            saved.craftTitle?.toLowerCase() === paramTitle.trim().toLowerCase();
          const matchesSlug = !paramSlug || saved.baseModelSlug === paramSlug;

          if (matchesTitle && matchesSlug) {
            const selectiveGuide = buildGuideFromSession(saved);
            if (selectiveGuide) {
              setGuide(selectiveGuide);
              setActiveStep(1);
              setPointsClaimed(false);
              return;
            }

            if (saved.material || saved.craftTitle) {
              void loadGuideFromBackend({
                material: paramMaterial ?? saved.material,
                category: paramCategory ?? saved.category,
                craftTitle: paramTitle ?? saved.craftTitle,
              });
              return;
            }
          }
        }
      } catch {
        // Ignore sessionStorage errors
      }

      if (paramMaterial || paramCategory || paramTitle) {
        void loadGuideFromBackend({
          material: paramMaterial ?? undefined,
          category: paramCategory ?? undefined,
          craftTitle: paramTitle ?? undefined,
        });
        return;
      }

      void loadGuideFromBackend({});
    }, 0);

    return () => clearTimeout(t);
  }, [
    loadGuideFromBackend,
    paramCategory,
    paramMaterial,
    paramSlug,
    paramTitle,
    upcycleContext,
  ]);

  const categoryIdeas = getCraftIdeasForMaterial(guide.material);
  const totalSteps = Math.max(1, guide.steps.length);
  const clampedStep = Math.max(1, Math.min(totalSteps, activeStep));
  const activeStepObj = guide.steps[clampedStep - 1] ?? guide.steps[0];
  const progressPercent = Math.round((clampedStep / totalSteps) * 100);
  const savedGrams = Math.round(guide.savedWeightKg * 1000);

  const handleGoToUpload = () => {
    if (!pointsClaimed) {
      recordTutorialCompletion(
        guide.craftTitle,
        guide.savedWeightKg,
        guide.bonusPoints
      );
      setPointsClaimed(true);
    }

    const updatedSession: SelectedCraftSession = {
      material: guide.material,
      category: guide.category,
      categoryLabel: guide.categoryLabel,
      craftTitle: guide.craftTitle,
      difficulty: guide.difficulty,
      estimatedMinutes: guide.estimatedMinutes,
      modelPreset: guide.modelPreset,
      baseModelSlug: guide.baseModelSlug,
      visualVariant: guide.visualVariant,
      usedTools: guide.toolsAndMaterials,
      matchBadge: guide.matchBadge,
      bonusPoints: guide.bonusPoints,
      customNotes: guide.customNotes,
    };

    try {
      window.sessionStorage.setItem(
        CRAFT_SESSION_KEY,
        JSON.stringify(updatedSession)
      );
    } catch {
      // Ignore storage errors
    }

    router.push(
      `/pameran?openUpload=true&judul=${encodeURIComponent(guide.craftTitle)}&bahan=${encodeURIComponent(guide.material)}`
    );
  };

  return (
    <div className="mx-auto w-full max-w-[1120px] space-y-3 px-4 sm:px-6 lg:px-8 xl:max-w-[1140px] min-[1400px]:max-w-[1240px] 2xl:max-w-[1340px]">
      <div className="flex flex-col justify-between gap-2.5 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-extrabold tracking-[-0.03em] text-zinc-900 sm:text-2xl lg:text-[28px]">
              Studio Perakitan Karya 3D
            </h1>
            {isGenerating && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                <span className="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-600" />
                Menyusun...
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs font-medium text-zinc-600 sm:text-[13px]">
            Simulasi interaktif langkah demi langkah daur ulang limbah anorganik
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/scan"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-900/12 bg-white px-3.5 text-xs font-semibold text-zinc-700 shadow-2xs transition-colors hover:bg-emerald-50/50"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kembali ke Scan AI</span>
          </Link>
          <button
            type="button"
            onClick={handleGoToUpload}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-800 active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Unggah ke Pameran Karya</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-emerald-900/10 bg-white px-4 py-3 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-4 sm:gap-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-200/80 bg-sky-50 text-sky-700">
              <Box className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-medium text-zinc-500">Material</p>
              <p className="text-sm font-bold text-zinc-900">{guide.material}</p>
              <p className="tabular-metrics text-[11px] text-zinc-500">
                Est. {savedGrams}g
              </p>
            </div>
          </div>

          <span
            aria-hidden="true"
            className="hidden h-9 w-px bg-zinc-200/80 sm:block"
          />

          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200/80 bg-emerald-50 text-emerald-700">
              <Sprout className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-medium text-zinc-500">
                Proyek Aktif
              </p>
              <p className="text-sm font-bold text-zinc-900">
                {guide.craftTitle}
              </p>
              <p className="tabular-metrics text-[11px] font-medium text-zinc-500">
                Estimasi: {guide.estimatedMinutes} Menit •{" "}
                <span className="font-semibold text-emerald-700">
                  +{guide.bonusPoints} Poin Hijau
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-1.5 lg:items-end">
          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_STUDIO_MATERIALS.map((mat) => {
              const active = guide.material.toLowerCase() === mat.toLowerCase();
              return (
                <button
                  key={mat}
                  type="button"
                  onClick={() => void loadGuideFromBackend({ material: mat })}
                  className={cn(
                    "cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                    active
                      ? "border-emerald-300 bg-emerald-50 font-semibold text-emerald-900"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-emerald-200 hover:bg-emerald-50/40"
                  )}
                >
                  {mat}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {categoryIdeas.map((idea) => {
              const active = idea.category === guide.category;
              return (
                <button
                  key={idea.id}
                  type="button"
                  onClick={() =>
                    void loadGuideFromBackend({
                      material: guide.material,
                      category: idea.category,
                      craftTitle: idea.craftTitle,
                    })
                  }
                  className={cn(
                    "cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                    active
                      ? "border-emerald-700 bg-emerald-700 font-semibold text-white"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-emerald-200 hover:bg-emerald-50/40"
                  )}
                >
                  {idea.craftTitle}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-4 lg:h-[clamp(410px,calc(100dvh_-_355px),580px)] lg:grid-cols-12">
        <section className="flex min-h-0 min-w-0 flex-col rounded-2xl border border-emerald-900/10 bg-white p-4 shadow-xs sm:p-5 lg:col-span-5 lg:h-full">
          <div className="flex items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-zinc-900">
              <ClipboardList
                className="h-4.5 w-4.5 text-emerald-700"
                aria-hidden="true"
              />
              <span>Panduan Langkah Perakitan</span>
            </h2>
            {guide.matchBadge && (
              <span className="rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-800">
                {guide.matchBadge}
              </span>
            )}
          </div>

          <div className="mt-2.5 border-b border-zinc-100 pb-3">
            <p className="text-xs font-semibold text-zinc-600">
              Alat Terpakai ({guide.toolsAndMaterials.length})
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {guide.toolsAndMaterials.map((tool) => (
                <span
                  key={tool}
                  className="max-w-full rounded-lg border border-zinc-200/80 bg-zinc-50 px-2.5 py-0.5 text-left text-[11px] leading-snug font-medium break-words text-zinc-700"
                >
                  {tool}
                </span>
              ))}
            </div>
            {guide.customNotes && (
              <p className="mt-1.5 text-[11px] text-zinc-500">
                Catatan bahan:{" "}
                <strong className="text-zinc-700">{guide.customNotes}</strong>
              </p>
            )}
          </div>

          <div className="mt-3 flex-1 overflow-y-auto pr-1">
            <ol className="relative space-y-2.5">
              {guide.steps.map((step, idx) => {
                const isSelected = clampedStep === step.stepNumber;
                const isDone = step.stepNumber < clampedStep;
                const isLast = idx === guide.steps.length - 1;

                return (
                  <li key={step.stepNumber} className="relative pl-7">
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute top-5 left-[9px] -bottom-2.5 w-px",
                          isDone ? "bg-emerald-300" : "bg-zinc-200"
                        )}
                      />
                    )}

                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute top-1.5 left-0 flex h-5 w-5 items-center justify-center rounded-full border transition-colors",
                        isSelected
                          ? "border-emerald-600 bg-emerald-50 ring-2 ring-emerald-200"
                          : isDone
                            ? "border-emerald-600 bg-emerald-600"
                            : "border-zinc-300 bg-white"
                      )}
                    >
                      {isSelected ? (
                        <span className="h-2 w-2 rounded-full bg-emerald-700" />
                      ) : isDone ? (
                        <span className="h-1.5 w-1.5 rounded-full bg-white" />
                      ) : (
                        <span className="h-1.5 w-1.5 rounded-full bg-zinc-300" />
                      )}
                    </span>

                    <button
                      type="button"
                      onClick={() => setActiveStep(step.stepNumber)}
                      className={cn(
                        "w-full cursor-pointer rounded-xl px-2.5 py-1.5 text-left transition-colors",
                        isSelected
                          ? "bg-emerald-50/70"
                          : "hover:bg-zinc-50"
                      )}
                    >
                      <p
                        className={cn(
                          "text-xs font-semibold",
                          isSelected
                            ? "text-emerald-800"
                            : isDone
                              ? "text-zinc-700"
                              : "text-zinc-500"
                        )}
                      >
                        Langkah {step.stepNumber}
                        {isSelected ? " (Aktif)" : ""}
                      </p>
                      <p
                        className={cn(
                          "mt-0.5 text-[13.5px] font-bold leading-snug",
                          isSelected ? "text-zinc-900" : "text-zinc-800"
                        )}
                      >
                        {step.title}
                      </p>
                      {isSelected && (
                        <div className="mt-1 space-y-1.5">
                          <p className="text-xs leading-relaxed text-zinc-600">
                            {step.description}
                          </p>
                          {step.toolTip && (
                            <p className="rounded-lg border border-emerald-200/80 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700">
                              <strong className="text-emerald-800">
                                Tips Alat:
                              </strong>{" "}
                              {step.toolTip}
                            </p>
                          )}
                        </div>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="mt-3 border-t border-zinc-100 pt-3">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
              <div
                style={{ width: `${progressPercent}%` }}
                className="h-full rounded-full bg-emerald-600 transition-all duration-300"
              />
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="tabular-metrics font-medium text-zinc-500">
                Langkah {clampedStep} dari {totalSteps} ({progressPercent}%)
              </span>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={clampedStep <= 1}
                  onClick={() => setActiveStep((s) => Math.max(1, s - 1))}
                  className="inline-flex cursor-pointer items-center gap-1 font-medium text-zinc-600 transition-colors hover:text-zinc-900 disabled:cursor-not-allowed disabled:text-zinc-300"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sebelumnya</span>
                </button>
                <button
                  type="button"
                  disabled={clampedStep >= totalSteps}
                  onClick={() =>
                    setActiveStep((s) => Math.min(totalSteps, s + 1))
                  }
                  className="inline-flex cursor-pointer items-center gap-1 font-semibold text-zinc-900 transition-colors hover:text-emerald-700 disabled:cursor-not-allowed disabled:text-zinc-300"
                >
                  <span>Selanjutnya</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>

        <div className="min-h-0 min-w-0 lg:col-span-7 lg:h-full">
          <StudioAssembly3D
            modelPreset={guide.modelPreset}
            material={guide.material}
            category={guide.category}
            baseModelSlug={guide.baseModelSlug}
            visualVariant={guide.visualVariant}
            craftTitle={guide.craftTitle}
            activeStep={clampedStep}
            totalSteps={totalSteps}
            activeFocusPart={activeStepObj?.highlightPart}
            steps={guide.steps}
            toolsAndMaterials={guide.toolsAndMaterials}
            onChangeStep={setActiveStep}
            cutLineLabel={guide.steps[0]?.cutLineLabel}
          />
        </div>
      </div>

      <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-emerald-900/10 bg-white px-5 py-3 shadow-xs sm:flex-row">
        <div className="flex items-center gap-2.5 text-center sm:text-left">
          <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-emerald-200/80 bg-emerald-50 text-emerald-700 sm:flex">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <p className="text-xs font-medium text-zinc-700 sm:text-[13px]">
            <strong className="font-bold text-zinc-900">Selesai merakit?</strong>{" "}
            Publikasikan karya{" "}
            <strong className="font-semibold text-zinc-900">
              &ldquo;{guide.craftTitle}&rdquo;
            </strong>{" "}
            Anda ke Pameran Karya untuk berbagi inspirasi dan klaim{" "}
            <strong className="font-semibold text-emerald-700">
              +{guide.bonusPoints} Poin Hijau!
            </strong>
          </p>
        </div>

        <button
          type="button"
          onClick={handleGoToUpload}
          className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-xs font-semibold whitespace-nowrap text-white shadow-xs transition-colors hover:bg-emerald-800 active:scale-[0.98] sm:text-sm"
        >
          <span>Selesai &amp; Unggah ke Pameran Karya</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
