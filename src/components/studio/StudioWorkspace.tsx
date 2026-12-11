"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  Sparkles,
  Wrench,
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
  const activeStepObj = guide.steps[activeStep - 1] ?? guide.steps[0];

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
    <div className="mx-auto w-full max-w-[1660px] space-y-3 px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-2 lg:flex-row lg:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-3 py-1 text-[11px] font-bold text-[#0F5132] shadow-2xs backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Riva AI • Generator Panduan &amp; 3D Studio{" "}
              {isGenerating ? "(Menyusun...)" : ""}
            </span>
          </span>
          <h1 className="mt-1 text-xl font-extrabold tracking-[-0.03em] text-[#05241B] sm:text-2xl lg:text-[26px] [@media(min-height:860px)]:text-[30px]">
            Studio Perakitan Karya 3D
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/scan"
            className="rounded-full border border-white/80 bg-white/70 px-3.5 py-1.5 text-xs font-semibold text-[#05241B] backdrop-blur-md hover:bg-white"
          >
            ← Kembali ke Scan AI
          </Link>
          <Link
            href="/pameran"
            className="rounded-full border border-white/80 bg-white/70 px-3.5 py-1.5 text-xs font-semibold text-[#0F5132] backdrop-blur-md hover:bg-white"
          >
            Lihat Pameran Karya
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-white/80 bg-white/70 px-3.5 py-2.5 shadow-sm backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#05241B]">Bahan:</span>
          {QUICK_STUDIO_MATERIALS.map((mat) => {
            const active = guide.material.toLowerCase() === mat.toLowerCase();
            return (
              <button
                key={mat}
                type="button"
                onClick={() => void loadGuideFromBackend({ material: mat })}
                className={cn(
                  "cursor-pointer rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold transition-all",
                  active
                    ? "border-[#05241B] bg-[#05241B] text-white"
                    : "border-white/90 bg-white/80 text-zinc-700 hover:bg-white"
                )}
              >
                {mat}
              </button>
            );
          })}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-emerald-950/8 pt-2">
          <span className="text-xs font-bold text-[#05241B]">Ide Karya:</span>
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
                  "cursor-pointer rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold transition-all",
                  active
                    ? "border-emerald-500 bg-emerald-50 text-[#0F5132]"
                    : "border-white/80 bg-white/60 text-zinc-600 hover:bg-white"
                )}
              >
                {idea.craftTitle}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-4 lg:h-[clamp(390px,calc(100dvh_-_375px),585px)] lg:grid-cols-12">
        <section className="flex min-h-0 min-w-0 flex-col rounded-3xl border border-white bg-white/95 p-4 shadow-xl shadow-emerald-950/8 sm:p-5 lg:col-span-5 lg:h-full lg:overflow-y-auto">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-[#0F5132]">
                {guide.material}
              </span>
              {guide.matchBadge && (
                <span className="rounded-full border border-emerald-200 bg-white px-3 py-1 text-[11px] font-semibold text-[#108A65]">
                  {guide.matchBadge}
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-3 py-1 text-[11px] font-semibold text-zinc-700">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {guide.estimatedMinutes} Menit
              </span>
              <span className="rounded-full bg-[#05241B] px-3 py-1 text-[11px] font-bold text-emerald-300">
                +{guide.bonusPoints} Poin
              </span>
            </div>

            <h2 className="mt-2 text-lg font-extrabold tracking-tight text-[#05241B] sm:text-xl [@media(min-height:860px)]:text-2xl">
              {guide.craftTitle}
            </h2>

            <div className="mt-2.5 rounded-2xl border border-emerald-950/8 bg-[#F4FAF7] p-3">
              <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#05241B]">
                <Wrench
                  className="h-3.5 w-3.5 text-[#0F5132]"
                  aria-hidden="true"
                />
                Alat Terpakai ({guide.toolsAndMaterials.length})
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {guide.toolsAndMaterials.map((tool) => (
                  <span
                    key={tool}
                    className="rounded-full border border-emerald-200/80 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700"
                  >
                    {tool}
                  </span>
                ))}
              </div>
              {guide.customNotes && (
                <p className="mt-2 text-[11px] text-zinc-600">
                  Catatan bahan: <strong>{guide.customNotes}</strong>
                </p>
              )}
            </div>

            <div className="mt-3 space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-zinc-500 uppercase">
                <Layers
                  className="h-3.5 w-3.5 text-[#0F5132]"
                  aria-hidden="true"
                />
                {guide.steps.length} Langkah Perakitan
              </p>

              {guide.steps.map((step) => {
                const isSelected = activeStep === step.stepNumber;
                return (
                  <button
                    key={step.stepNumber}
                    type="button"
                    onClick={() => setActiveStep(step.stepNumber)}
                    className={cn(
                      "w-full cursor-pointer rounded-2xl border p-2.5 text-left transition-all sm:p-3",
                      isSelected
                        ? "border-emerald-500 bg-emerald-50/75 shadow-sm"
                        : "border-zinc-200/80 bg-[#FAFAFA] hover:border-emerald-300 hover:bg-emerald-50/35"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#05241B]">
                        <span className="font-mono text-[#0F5132]">
                          Langkah {step.stepNumber}.
                        </span>{" "}
                        {step.title}
                      </p>
                      {isSelected && (
                        <span className="shrink-0 rounded-full bg-[#05241B] px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                          Sorot 3D
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs leading-snug text-zinc-600">
                      {step.description}
                    </p>
                    {step.toolTip && (
                      <p className="mt-1 rounded-lg border border-amber-200/80 bg-amber-50/75 px-2 py-0.5 text-[10.5px] font-medium text-amber-900">
                        <strong>Tips Alat:</strong> {step.toolTip}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <div className="min-h-0 min-w-0 lg:col-span-7 lg:h-full">
          <StudioAssembly3D
            modelPreset={guide.modelPreset}
            baseModelSlug={guide.baseModelSlug}
            visualVariant={guide.visualVariant}
            craftTitle={guide.craftTitle}
            activeStep={activeStep}
            totalSteps={guide.steps.length}
            activeFocusPart={activeStepObj?.highlightPart}
            steps={guide.steps}
            toolsAndMaterials={guide.toolsAndMaterials}
            onChangeStep={setActiveStep}
            cutLineLabel={guide.steps[0]?.cutLineLabel}
          />
        </div>
      </div>

      <div className="flex flex-col items-center justify-between gap-4 rounded-3xl border border-emerald-400/20 bg-[#05241B] px-5 py-3.5 text-white shadow-2xl sm:flex-row [@media(min-height:860px)]:px-6 [@media(min-height:860px)]:py-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Langkah Terakhir Siklus Daur Ulang DAURIVA
          </p>
          <h3 className="mt-0.5 text-base font-extrabold tracking-tight sm:text-lg [@media(min-height:860px)]:text-xl">
            Karya &ldquo;{guide.craftTitle}&rdquo; siap dipamerkan ke komunitas
            DIY!
          </h3>
        </div>

        <button
          type="button"
          onClick={handleGoToUpload}
          className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#16A34A] to-[#10B981] px-5 text-xs font-bold text-white shadow-lg shadow-emerald-950/35 transition-all hover:brightness-110 active:scale-[0.98] sm:text-sm [@media(min-height:860px)]:h-11"
        >
          <span>Selesai Membuat? Unggah Hasil Karya</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
