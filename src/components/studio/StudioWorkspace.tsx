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
  CraftIdeaCategory,
  GeneratedCraftGuide,
  SelectedCraftSession,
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
      <div className="flex h-[460px] w-full items-center justify-center rounded-3xl border border-emerald-400/20 bg-[#05241B] text-xs font-medium text-emerald-200/85 shadow-2xl">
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

export function StudioWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { recordTutorialCompletion } = useAppState();

  const paramMaterial = searchParams.get("material");
  const paramCategory = searchParams.get("kategori") as CraftIdeaCategory | null;
  const paramTitle = searchParams.get("judul");

  const [guide, setGuide] = useState<GeneratedCraftGuide>(() =>
    generateLocalCraftGuide({
      material: paramMaterial ?? undefined,
      category: paramCategory ?? undefined,
      craftTitle: paramTitle ?? undefined,
    })
  );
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
      setGuide(localBaseline);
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
          setGuide(data);
        }
      } catch {
        // Keep clean local offline fallback
      } finally {
        setIsGenerating(false);
      }
    },
    []
  );

  // Hydrate initial selection from query params or sessionStorage
  useEffect(() => {
    if (paramMaterial || paramCategory || paramTitle) {
      void loadGuideFromBackend({
        material: paramMaterial ?? undefined,
        category: paramCategory ?? undefined,
        craftTitle: paramTitle ?? undefined,
      });
      return;
    }

    try {
      const raw = window.sessionStorage.getItem(CRAFT_SESSION_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<SelectedCraftSession>;
        if (saved.material || saved.craftTitle) {
          void loadGuideFromBackend({
            material: saved.material,
            category: saved.category,
            craftTitle: saved.craftTitle,
          });
          return;
        }
      }
    } catch {
      // Ignore sessionStorage errors
    }

    void loadGuideFromBackend({});
  }, [loadGuideFromBackend, paramCategory, paramMaterial, paramTitle]);

  const categoryIdeas = getCraftIdeasForMaterial(guide.material);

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
    <div className="mx-auto w-full max-w-[1380px] space-y-5 px-4 sm:px-6">
      {/* Header + Direct Material & Idea Quick Switcher */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-3 py-1 text-[11px] font-bold text-[#0F5132] shadow-2xs backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Riva AI • Generator Panduan &amp; 3D Studio{" "}
              {isGenerating ? "(Menyusun...)" : ""}
            </span>
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-[#05241B] sm:text-4xl">
            Studio Perakitan Karya 3D
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/scan"
            className="rounded-full border border-white/80 bg-white/70 px-4 py-2 text-xs font-semibold text-[#05241B] backdrop-blur-md hover:bg-white"
          >
            ← Kembali ke Scan AI
          </Link>
          <Link
            href="/pameran"
            className="rounded-full border border-white/80 bg-white/70 px-4 py-2 text-xs font-semibold text-[#0F5132] backdrop-blur-md hover:bg-white"
          >
            Lihat Pameran Karya
          </Link>
        </div>
      </div>

      {/* Material & Category Selector Bar */}
      <div className="rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl">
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
                  "cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-all",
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

        <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-emerald-950/8 pt-2.5">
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
                  "cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-all",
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

      {/* 2-Column Main Split: Left Assembly Summary | Right Interactive 3D Viewport */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN (5 cols): Riva AI Crafting Guide */}
        <section className="flex min-w-0 flex-col justify-between rounded-3xl border border-white bg-white/95 p-6 shadow-xl shadow-emerald-950/8 lg:col-span-5">
          <div>
            {/* Guide Header */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-[#0F5132]">
                {guide.material}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-3 py-1 text-[11px] font-semibold text-zinc-700">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {guide.estimatedMinutes} Menit
              </span>
              <span className="rounded-full bg-[#05241B] px-3 py-1 text-[11px] font-bold text-emerald-300">
                +{guide.bonusPoints} Poin
              </span>
            </div>

            <h2 className="mt-3 text-xl font-extrabold tracking-tight text-[#05241B] sm:text-2xl">
              {guide.craftTitle}
            </h2>

            {/* Alat & Bahan Tambahan */}
            <div className="mt-4 rounded-2xl border border-emerald-950/8 bg-[#F4FAF7] p-4">
              <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#05241B]">
                <Wrench className="h-3.5 w-3.5 text-[#0F5132]" aria-hidden="true" />
                Alat &amp; Bahan Tambahan
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {guide.toolsAndMaterials.map((tool) => (
                  <span
                    key={tool}
                    className="rounded-full border border-emerald-200/80 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-700"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>

            {/* 4 Numbered Assembly Steps Synced to 3D Slider */}
            <div className="mt-5 space-y-2.5">
              <p className="flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-zinc-500 uppercase">
                <Layers className="h-3.5 w-3.5 text-[#0F5132]" aria-hidden="true" />
                4 Langkah Perakitan Ringkas
              </p>

              {guide.steps.map((step) => {
                const isSelected = activeStep === step.stepNumber;
                return (
                  <button
                    key={step.stepNumber}
                    type="button"
                    onClick={() => setActiveStep(step.stepNumber)}
                    className={cn(
                      "w-full cursor-pointer rounded-2xl border p-3.5 text-left transition-all",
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
                    <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                      {step.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN (7 cols): Parametric R3F Exploded-View 3D Viewport + 4-Step Slider */}
        <div className="min-w-0 lg:col-span-7">
          <StudioAssembly3D
            modelPreset={guide.modelPreset}
            craftTitle={guide.craftTitle}
            activeStep={activeStep}
            onChangeStep={setActiveStep}
            cutLineLabel={guide.steps[0]?.cutLineLabel}
          />
        </div>
      </div>

      {/* Prominent Bottom CTA to /pameran?openUpload=true */}
      <div className="flex flex-col items-center justify-between gap-4 rounded-3xl border border-emerald-400/20 bg-[#05241B] p-6 text-white shadow-2xl sm:flex-row">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Langkah Terakhir Siklus Daur Ulang DAURIVA
          </p>
          <h3 className="mt-1 text-lg font-extrabold tracking-tight sm:text-xl">
            Karya &ldquo;{guide.craftTitle}&rdquo; siap dipamerkan ke komunitas Bantul!
          </h3>
        </div>

        <button
          type="button"
          onClick={handleGoToUpload}
          className="inline-flex h-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#16A34A] to-[#10B981] px-6 text-sm font-bold text-white shadow-lg shadow-emerald-950/35 transition-all hover:brightness-110 active:scale-[0.98]"
        >
          <span>Selesai Membuat? Unggah Hasil Karya</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
