"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Box,
  ChevronLeft,
  ChevronRight,
  Layers,
  Sparkles,
  Square,
  Volume2,
  Wrench,
} from "lucide-react";
import type { GeneratedCraftStep } from "@/lib/types";
import { cn } from "@/lib/utils";

interface InteractiveStepBlueprintProps {
  craftTitle: string;
  steps: GeneratedCraftStep[];
  activeStep: number;
  onChangeStep: (step: number) => void;
  toolsAndMaterials: string[];
  canSwitchTo3D?: boolean;
  onSwitchTo3D?: () => void;
}

export function InteractiveStepBlueprint({
  craftTitle,
  steps,
  activeStep,
  onChangeStep,
  toolsAndMaterials,
  canSwitchTo3D = false,
  onSwitchTo3D,
}: InteractiveStepBlueprintProps) {
  const totalSteps = Math.max(1, steps.length);
  const clampedStep = Math.max(1, Math.min(totalSteps, activeStep));
  const currentStep = steps[clampedStep - 1] ?? steps[0];

  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const autoPlayingRef = useRef<boolean>(false);
  const stepsRef = useRef<GeneratedCraftStep[]>(steps);
  const speakStepRef = useRef<((stepNum: number, cascadeNext: boolean) => void) | null>(null);

  useEffect(() => {
    stepsRef.current = steps;
  }, [steps]);

  const stopSpeech = useCallback(() => {
    autoPlayingRef.current = false;
    setIsAutoPlaying(false);
    setIsSpeaking(false);
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech synthesis cancellation errors
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, [stopSpeech]);

  const speakStepAtIndex = useCallback(
    (stepNum: number, cascadeNext: boolean) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }

      const list = stepsRef.current;
      const target = list[stepNum - 1];
      if (!target) {
        stopSpeech();
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const tipSegment = target.toolTip
          ? ` Tips alat: ${target.toolTip}.`
          : "";
        const utterance = new SpeechSynthesisUtterance(
          `Langkah ${target.stepNumber}: ${target.title}. ${target.description}.${tipSegment}`
        );
        utterance.lang = "id-ID";
        utterance.rate = 1.0;

        utterance.onstart = () => {
          setIsSpeaking(true);
        };

        utterance.onend = () => {
          if (
            cascadeNext &&
            autoPlayingRef.current &&
            stepNum < list.length
          ) {
            const nextStep = stepNum + 1;
            onChangeStep(nextStep);
            speakStepRef.current?.(nextStep, true);
          } else {
            autoPlayingRef.current = false;
            setIsAutoPlaying(false);
            setIsSpeaking(false);
          }
        };

        utterance.onerror = () => {
          autoPlayingRef.current = false;
          setIsAutoPlaying(false);
          setIsSpeaking(false);
        };

        window.speechSynthesis.speak(utterance);
      } catch {
        autoPlayingRef.current = false;
        setIsAutoPlaying(false);
        setIsSpeaking(false);
      }
    },
    [onChangeStep, stopSpeech]
  );

  useEffect(() => {
    speakStepRef.current = speakStepAtIndex;
  }, [speakStepAtIndex]);

  const handlePlaySingleStep = () => {
    autoPlayingRef.current = false;
    setIsAutoPlaying(false);
    speakStepAtIndex(clampedStep, false);
  };

  const handleToggleAutoPlay = () => {
    if (isAutoPlaying || isSpeaking) {
      stopSpeech();
      return;
    }
    autoPlayingRef.current = true;
    setIsAutoPlaying(true);
    speakStepAtIndex(clampedStep, true);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="relative flex min-h-[380px] w-full flex-col justify-between overflow-hidden rounded-3xl border border-emerald-400/20 bg-[#05241B] p-5 text-white shadow-2xl shadow-emerald-950/30 sm:min-h-[460px] sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(16,185,129,0.18),transparent_55%),radial-gradient(circle_at_80%_80%,rgba(52,211,153,0.12),transparent_50%)]"
        />

        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-white/10 px-3.5 py-1 text-[11px] font-semibold text-emerald-100 backdrop-blur-md">
              <Sparkles
                className="h-3.5 w-3.5 text-emerald-300"
                aria-hidden="true"
              />
              <span>Interactive Step Blueprint • Riva AI</span>
            </span>

            <div className="flex items-center gap-2">
              {canSwitchTo3D && onSwitchTo3D && (
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    onSwitchTo3D();
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-white/20"
                >
                  <Box className="h-3 w-3 text-emerald-300" aria-hidden="true" />
                  <span>Lihat Model 3D</span>
                </button>
              )}
              <span className="tabular-metrics rounded-full border border-emerald-400/30 bg-emerald-500/20 px-3 py-1 font-mono text-[11px] font-bold text-emerald-200">
                Langkah {clampedStep} / {totalSteps}
              </span>
            </div>
          </div>

          {currentStep && (
            <div className="rounded-2xl border border-white/15 bg-white/[0.07] p-5 backdrop-blur-xl">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 font-mono text-[11px] font-bold text-emerald-300">
                  <Layers className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {craftTitle} • Tahap 0{currentStep.stepNumber}
                  </span>
                </span>
                <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-100/80 uppercase">
                  Fokus: {currentStep.highlightPart}
                </span>
              </div>

              <h3 className="mt-3 text-lg font-extrabold tracking-tight text-white sm:text-xl">
                {currentStep.title}
              </h3>

              <p className="mt-2 text-xs leading-relaxed text-emerald-50/90 sm:text-sm">
                {currentStep.description}
              </p>

              {currentStep.toolTip && (
                <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-500/15 px-3.5 py-2.5 text-xs text-amber-100">
                  <strong className="font-bold text-amber-300">
                    Tips Alat:
                  </strong>{" "}
                  {currentStep.toolTip}
                </div>
              )}
            </div>
          )}

          <div className="rounded-2xl border border-white/12 bg-white/[0.05] p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-200">
              <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Daftar Alat Terpakai</span>
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {toolsAndMaterials.map((tool) => (
                <span
                  key={tool}
                  className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-50"
                >
                  {tool}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-white/15 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleAutoPlay}
              className={cn(
                "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-all active:scale-[0.98]",
                isAutoPlaying || isSpeaking
                  ? "bg-rose-500 text-white hover:bg-rose-600"
                  : "bg-gradient-to-r from-[#16A34A] to-[#10B981] text-white shadow-md hover:brightness-110"
              )}
            >
              {isAutoPlaying || isSpeaking ? (
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {isAutoPlaying
                  ? "Hentikan Panduan Suara"
                  : "Putar Panduan Suara Otomatis"}
              </span>
            </button>

            <button
              type="button"
              onClick={handlePlaySingleStep}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
            >
              <Volume2 className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              <span>Bacakan Langkah {clampedStep}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={clampedStep <= 1}
              onClick={() => onChangeStep(Math.max(1, clampedStep - 1))}
              aria-label="Langkah sebelumnya"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={clampedStep >= totalSteps}
              onClick={() => onChangeStep(Math.min(totalSteps, clampedStep + 1))}
              aria-label="Langkah berikutnya"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-white bg-white/90 p-4 shadow-md backdrop-blur-xl">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[#05241B]">
            Navigasi Langkah Blueprint Riva AI
          </span>
          <span className="tabular-metrics rounded-full bg-[#05241B] px-3 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
            Langkah {clampedStep} / {totalSteps}
          </span>
        </div>

        <div
          className={cn(
            "mt-3 grid gap-2",
            totalSteps === 3
              ? "grid-cols-3"
              : totalSteps >= 5
                ? "grid-cols-5"
                : "grid-cols-4"
          )}
        >
          {steps.map((step) => {
            const active = clampedStep === step.stepNumber;
            return (
              <button
                key={step.stepNumber}
                type="button"
                onClick={() => onChangeStep(step.stepNumber)}
                className={cn(
                  "cursor-pointer rounded-xl border py-1.5 text-[11px] font-bold transition-all",
                  active
                    ? "border-[#05241B] bg-[#05241B] text-white shadow-xs"
                    : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-emerald-50 hover:text-[#0F5132]"
                )}
              >
                Langkah {step.stepNumber}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
