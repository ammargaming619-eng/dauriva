"use client";

import { Component, Suspense, lazy, useState, type ReactNode } from "react";
import {
  Box,
  Layers,
  Maximize2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from "lucide-react";
import { InteractiveStepBlueprint } from "@/components/studio/InteractiveStepBlueprint";
import type {
  BaseModelSlug,
  CraftIdeaCategory,
  GeneratedCraftStep,
  UpcycleModelPreset,
  VisualVariant,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const StudioCanvas = lazy(() =>
  import("@/components/3d/StudioCanvas").then((mod) => ({
    default: mod.StudioCanvas,
  }))
);

interface StudioAssembly3DProps {
  modelPreset: UpcycleModelPreset;
  material?: string;
  category?: CraftIdeaCategory;
  baseModelSlug?: BaseModelSlug;
  visualVariant?: VisualVariant;
  craftTitle: string;
  activeStep: number;
  totalSteps?: number;
  activeFocusPart?: string;
  steps?: GeneratedCraftStep[];
  toolsAndMaterials?: string[];
  onChangeStep: (step: number) => void;
  cutLineLabel?: string;
}

class StudioWebGLBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export function StudioAssembly3D({
  material = "Botol Plastik PET",
  category = "kebun",
  baseModelSlug,
  visualVariant,
  craftTitle,
  activeStep,
  totalSteps,
  steps = [],
  toolsAndMaterials = [],
  onChangeStep,
}: StudioAssembly3DProps) {
  const [autoSpin, setAutoSpin] = useState<boolean>(true);
  const [explodedForce, setExplodedForce] = useState<boolean>(false);
  const [showBlueprint, setShowBlueprint] = useState<boolean>(false);
  const [zoomSignal, setZoomSignal] = useState<{ factor: number; seq: number }>({
    factor: 1,
    seq: 0,
  });
  const [resetSeq, setResetSeq] = useState<number>(0);

  const stepCount = Math.max(
    1,
    totalSteps ?? (steps.length > 0 ? steps.length : 4)
  );
  const clampedStep = Math.max(1, Math.min(stepCount, activeStep));

  const activeStageLabel =
    steps[clampedStep - 1]?.title
      ? `Langkah ${clampedStep}: ${steps[clampedStep - 1]!.title}`
      : `Langkah ${clampedStep} dari ${stepCount}`;

  const blueprintFallback = (
    <InteractiveStepBlueprint
      craftTitle={craftTitle}
      steps={steps}
      activeStep={clampedStep}
      onChangeStep={onChangeStep}
      toolsAndMaterials={toolsAndMaterials}
      canSwitchTo3D
      onSwitchTo3D={() => setShowBlueprint(false)}
    />
  );

  if (showBlueprint) {
    return blueprintFallback;
  }

  return (
    <section className="flex h-full min-h-0 flex-col rounded-2xl border border-emerald-900/10 bg-white p-3.5 shadow-xs sm:p-4">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h2 className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-zinc-900">
          <Box className="h-4.5 w-4.5 text-emerald-700" aria-hidden="true" />
          <span>Visualisasi Interaktif 3D</span>
        </h2>
        <span className="tabular-metrics rounded-full border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-emerald-800">
          Langkah {clampedStep} / {stepCount}
        </span>
      </div>

      <div className="relative h-[340px] w-full overflow-hidden rounded-2xl bg-[#0F172A] sm:h-[420px] lg:h-auto lg:min-h-0 lg:flex-1">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(56,189,248,0.12),transparent_62%)]"
        />

        <div className="pointer-events-none absolute inset-x-3 top-2.5 z-20 flex justify-center sm:inset-x-4 sm:top-4 sm:pr-36">
          <span className="max-w-[88%] truncate rounded-xl border border-white/15 bg-slate-900/80 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md sm:max-w-full sm:px-3.5 sm:py-1.5 sm:text-xs">
            {activeStageLabel}
          </span>
        </div>

        <div className="pointer-events-auto absolute top-11 right-2.5 z-20 flex flex-col gap-1.5 sm:top-4 sm:right-4">
          <button
            type="button"
            onClick={() => setAutoSpin((s) => !s)}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[10.5px] font-semibold backdrop-blur-md transition-colors sm:px-3 sm:py-1.5 sm:text-[11px]",
              autoSpin
                ? "border-emerald-400/40 bg-slate-900/85 text-white"
                : "border-white/15 bg-slate-900/70 text-slate-200 hover:bg-slate-900/90"
            )}
          >
            {autoSpin ? (
              <Pause
                className="h-3.5 w-3.5 text-emerald-300"
                aria-hidden="true"
              />
            ) : (
              <Play
                className="h-3.5 w-3.5 text-emerald-300"
                aria-hidden="true"
              />
            )}
            <span>Putar 360°</span>
          </button>

          <button
            type="button"
            onClick={() => setShowBlueprint(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/80 px-2.5 py-1 text-[10.5px] font-semibold text-white backdrop-blur-md transition-colors hover:bg-slate-900/95 sm:px-3 sm:py-1.5 sm:text-[11px]"
          >
            <Layers
              className="h-3.5 w-3.5 text-emerald-300"
              aria-hidden="true"
            />
            <span>Blueprint &amp; Suara</span>
          </button>

          <button
            type="button"
            onClick={() => setExplodedForce((v) => !v)}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[10.5px] font-semibold backdrop-blur-md transition-colors sm:px-3 sm:py-1.5 sm:text-[11px]",
              explodedForce
                ? "border-emerald-400/50 bg-emerald-900/80 text-emerald-100"
                : "border-white/15 bg-slate-900/80 text-white hover:bg-slate-900/95"
            )}
          >
            <Maximize2
              className="h-3.5 w-3.5 text-emerald-300"
              aria-hidden="true"
            />
            <span>Exploded View</span>
          </button>
        </div>

        <div className="pointer-events-auto absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-xl border border-white/15 bg-slate-900/75 p-1 backdrop-blur-md">
          <button
            type="button"
            aria-label="Reset sudut kamera 3D"
            onClick={() => setResetSeq((s) => s + 1)}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-200 transition-colors hover:bg-white/15 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <span aria-hidden="true" className="h-4 w-px bg-white/15" />
          <button
            type="button"
            aria-label="Perbesar model 3D"
            onClick={() =>
              setZoomSignal((prev) => ({ factor: 0.84, seq: prev.seq + 1 }))
            }
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-200 transition-colors hover:bg-white/15 hover:text-white"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Perkecil model 3D"
            onClick={() =>
              setZoomSignal((prev) => ({ factor: 1.18, seq: prev.seq + 1 }))
            }
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-200 transition-colors hover:bg-white/15 hover:text-white"
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <StudioWebGLBoundary fallback={blueprintFallback}>
          <Suspense
            fallback={
              <div className="flex h-full w-full items-center justify-center bg-[#0F172A] text-xs font-medium text-emerald-200/80">
                Memuat Studio 3D Interaktif...
              </div>
            }
          >
            <StudioCanvas
              activeStep={clampedStep}
              totalSteps={stepCount}
              exploded={explodedForce}
              material={material}
              category={category}
              craftTitle={craftTitle}
              baseModelSlug={baseModelSlug}
              visualVariant={visualVariant}
              autoSpin={autoSpin}
              zoomSignal={zoomSignal}
              resetSeq={resetSeq}
            />
          </Suspense>
        </StudioWebGLBoundary>
      </div>
    </section>
  );
}
