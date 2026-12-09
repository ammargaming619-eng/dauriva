"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Box,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  GraduationCap,
  Leaf,
  MapPin,
  QrCode,
  Recycle,
  RotateCcw,
  Scissors,
  Send,
  Sparkles,
  Sprout,
  Upload,
  Video,
  Volume2,
  Wrench,
  X,
} from "lucide-react";
import { useAppState } from "@/context/AppStateContext";
import { useRole } from "@/context/RoleContext";
import {
  CRAFT_SESSION_KEY,
  evaluateScanDecision,
} from "@/lib/data/craft-ideas";
import {
  SCAN_PRESETS,
  buildSimulatedScanResult,
} from "@/lib/data/scan-presets";
import type {
  CraftIdeaCategory,
  CraftIdeaOption,
  ScanAgentResponse,
  ScanDetectedItem,
  ScanPresetId,
  SelectedCraftSession,
  WasteStream,
} from "@/lib/types";
import { cn } from "@/lib/utils";

interface ChatMessage {
  id: string;
  sender: "user" | "lumi";
  text: string;
}

const KIOSK_QR_MATRIX = [
  1, 1, 1, 0, 1, 1, 1, 0, 1,
  1, 0, 1, 1, 0, 0, 1, 1, 0,
  1, 1, 1, 0, 1, 1, 1, 0, 1,
  0, 1, 0, 1, 0, 1, 0, 1, 0,
  1, 1, 0, 1, 1, 0, 1, 1, 1,
  0, 0, 1, 0, 1, 1, 0, 0, 1,
  1, 1, 1, 0, 1, 0, 1, 1, 1,
  1, 0, 1, 1, 0, 1, 1, 0, 1,
  1, 1, 1, 0, 1, 1, 0, 1, 1,
];

const QUICK_LUMI_PROMPTS = [
  "Bisa di-daur ulang?",
  "Tanya kategori",
  "Cara buang residu",
  "Titik setor terdekat",
] as const;

const REASONING_PIPELINE_STEPS = [
  "1. Input",
  "2. Deteksi",
  "3. Klasifikasi",
  "4. Selesai",
] as const;

function speakIndonesianInstruction(text: string): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "id-ID";
    utterance.rate = 1.02;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Gracefully ignore browser speech blocks
  }
}

function stripDataUrlHeader(dataUrl: string): {
  data: string;
  mimeType: string;
} {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (match && match[1] && match[2]) {
    return { mimeType: match[1], data: match[2].trim() };
  }
  const commaIdx = dataUrl.indexOf(",");
  return {
    mimeType: "image/jpeg",
    data: commaIdx >= 0 ? dataUrl.slice(commaIdx + 1).trim() : dataUrl.trim(),
  };
}

/**
 * Resizes images wider/taller than 1280px to keep multimodal latency low and
 * returns raw base64 data WITHOUT the `data:image/...;base64,` prefix.
 */
function extractCleanBase64AndResize(
  dataUrl: string,
  fallbackMime: string
): Promise<{ data: string; mimeType: string; previewDataUrl: string }> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const maxDim = 1280;
      const longest = Math.max(img.width, img.height);
      if (longest <= maxDim && dataUrl.startsWith("data:image/jpeg")) {
        const parsed = stripDataUrlHeader(dataUrl);
        resolve({
          data: parsed.data,
          mimeType: parsed.mimeType || fallbackMime,
          previewDataUrl: dataUrl,
        });
        return;
      }

      const scale = longest > maxDim ? maxDim / longest : 1;
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        const parsed = stripDataUrlHeader(dataUrl);
        resolve({
          data: parsed.data,
          mimeType: parsed.mimeType || fallbackMime,
          previewDataUrl: dataUrl,
        });
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const resizedUrl = canvas.toDataURL("image/jpeg", 0.85);
      const parsed = stripDataUrlHeader(resizedUrl);
      resolve({
        data: parsed.data,
        mimeType: "image/jpeg",
        previewDataUrl: resizedUrl,
      });
    };
    img.onerror = () => {
      const parsed = stripDataUrlHeader(dataUrl);
      resolve({
        data: parsed.data,
        mimeType: parsed.mimeType || fallbackMime,
        previewDataUrl: dataUrl,
      });
    };
    img.src = dataUrl;
  });
}

export function ScanWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const modeParam = searchParams.get("mode");
  const {
    locations,
    recordScanTelemetry,
    recordScanClaim,
    setLastScannedMaterials,
  } = useAppState();
  const { isPengelola } = useRole();

  const currentScanSessionIdRef = useRef<string | null>(null);

  // Standby by default ("Kamera Belum Aktif") matching clean minimal UX
  const [selectedPresetId, setSelectedPresetId] =
    useState<ScanPresetId | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<ScanAgentResponse | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean>(false);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [visibleStepsCount, setVisibleStepsCount] = useState<number>(0);
  const [showStepDetails, setShowStepDetails] = useState<boolean>(false);

  // Sample dropdown popover state
  const [sampleMenuOpen, setSampleMenuOpen] = useState<boolean>(false);
  const sampleMenuRef = useRef<HTMLDivElement>(null);

  // Camera state
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Kiosk Mode + QR countdown + Claim state (derived from URL param unless toggled)
  const [kioskOverride, setKioskOverride] = useState<boolean | null>(null);
  const kioskMode = kioskOverride ?? modeParam === "kiosk";
  const [qrSecondsLeft, setQrSecondsLeft] = useState<number>(60);
  const [claimed, setClaimed] = useState<boolean>(false);
  const [claimBanner, setClaimBanner] = useState<string | null>(null);

  // Chat Tanya Maskot Lumi state (starts clean without chat clutter until used)
  const [chatInput, setChatInput] = useState<string>("");
  const [chatLoading, setChatLoading] = useState<boolean>(false);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);

  // Close Simulasi Sampel popover on outside click or Escape
  useEffect(() => {
    if (!sampleMenuOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (
        sampleMenuRef.current &&
        !sampleMenuRef.current.contains(e.target as Node)
      ) {
        setSampleMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSampleMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [sampleMenuOpen]);

  // Stop webcam cleanly on unmount
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
    };
  }, [stopCamera]);

  // Step-by-step live agent reasoning reveal
  useEffect(() => {
    if (!scanResult) return;
    const total = scanResult.agent_steps.length;
    if (visibleStepsCount >= total) return;
    const t = setTimeout(() => {
      setVisibleStepsCount((c) => Math.min(total, c + 1));
    }, 180);
    return () => clearTimeout(t);
  }, [scanResult, visibleStepsCount]);

  // Dynamic QR 60s countdown when Kiosk mode is active with an audit result
  useEffect(() => {
    if (!kioskMode || !scanResult) return;
    const interval = setInterval(() => {
      setQrSecondsLeft((s) => (s <= 1 ? 60 : s - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [kioskMode, scanResult]);

  // Probe server Gemini readiness once
  useEffect(() => {
    let active = true;
    fetch("/api/scan")
      .then((res) => (res.ok ? res.json() : null))
      .then((info: { geminiConfigured?: boolean } | null) => {
        if (active && info && typeof info.geminiConfigured === "boolean") {
          setGeminiConfigured(info.geminiConfigured);
        }
      })
      .catch(() => {
        // Leave false when offline
      });
    return () => {
      active = false;
    };
  }, []);

  // Speak kiosk voice instruction when Kiosk mode is active with an audit result
  useEffect(() => {
    if (!kioskMode || !scanResult) return;
    speakIndonesianInstruction(
      scanResult.recommended_actions.kiosk_voice_instruction
    );
  }, [kioskMode, scanResult]);

  const applyScanOutcome = useCallback(
    (result: ScanAgentResponse) => {
      setScanResult(result);
      const cleanMaterials = result.items
        .filter((i) => i.category !== "residu")
        .map((i) => i.name);
      if (cleanMaterials.length > 0) {
        setLastScannedMaterials(cleanMaterials);
      }

      const sessionId = `scan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      currentScanSessionIdRef.current = sessionId;

      const primaryItem = result.items.find((i) => i.category !== "residu");
      const primaryStream: WasteStream = primaryItem?.category ?? "anorganik";
      const kgAmount = Number((result.total_diverted_gram / 1000).toFixed(2));
      const materialLabel =
        result.items
          .slice(0, 2)
          .map((i) => i.name)
          .join(" + ") || result.summary;

      recordScanTelemetry({
        scanSessionId: sessionId,
        summaryTitle: `Audit Scan: ${result.items.length} Objek`,
        materialLabel,
        primaryStream,
        divertedKgAmount: kgAmount,
        pointsEarned: result.total_points,
        isKiosk: kioskMode,
      });
    },
    [kioskMode, recordScanTelemetry, setLastScannedMaterials]
  );

  const runScanRequest = useCallback(
    async (payload: {
      presetId?: ScanPresetId;
      data?: string;
      mimeType?: string;
    }) => {
      setIsAnalyzing(true);
      setClaimed(false);
      setClaimBanner(null);
      setQrSecondsLeft(60);
      setVisibleStepsCount(1);

      try {
        const res = await fetch("/api/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...payload,
            locations,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as ScanAgentResponse;
          applyScanOutcome(data);
        } else {
          const fallback = buildSimulatedScanResult(
            payload.presetId ?? "mixed_canteen",
            locations
          );
          applyScanOutcome(fallback);
        }
      } catch {
        const fallback = buildSimulatedScanResult(
          payload.presetId ?? "mixed_canteen",
          locations
        );
        applyScanOutcome(fallback);
      } finally {
        setIsAnalyzing(false);
      }
    },
    [applyScanOutcome, locations]
  );

  const handleResetScan = () => {
    stopCamera();
    currentScanSessionIdRef.current = null;
    setSampleMenuOpen(false);
    setCameraError(null);
    setSelectedPresetId(null);
    setPreviewUrl(null);
    setScanResult(null);
    setVisibleStepsCount(0);
    setShowStepDetails(false);
    setClaimed(false);
    setClaimBanner(null);
  };

  const handleSelectPreset = (presetId: ScanPresetId) => {
    stopCamera();
    setSampleMenuOpen(false);
    setCameraError(null);
    const found = SCAN_PRESETS.find((p) => p.id === presetId) ?? SCAN_PRESETS[0]!;
    setSelectedPresetId(presetId);
    setPreviewUrl(found.imageUrl);
    void runScanRequest({ presetId });
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCamera();
    setSampleMenuOpen(false);
    setCameraError(null);
    setSelectedPresetId(null);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        void extractCleanBase64AndResize(
          reader.result,
          file.type || "image/jpeg"
        ).then(({ data, mimeType, previewDataUrl }) => {
          setPreviewUrl(previewDataUrl);
          void runScanRequest({ data, mimeType });
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const startLiveCamera = async () => {
    setSampleMenuOpen(false);
    setCameraError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setCameraError(
        "Kamera browser tidak tersedia pada perangkat ini. Gunakan Upload Foto atau Simulasi Sampel."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch {
      setCameraError(
        "Izin kamera ditolak atau perangkat tanpa webcam. Silakan pilih Simulasi Sampel di pojok kanan."
      );
    }
  };

  const captureCameraFrame = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;

    const maxDim = 1280;
    const longest = Math.max(video.videoWidth, video.videoHeight);
    const scale = longest > maxDim ? maxDim / longest : 1;

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    const { data, mimeType } = stripDataUrlHeader(dataUrl);
    stopCamera();
    setSelectedPresetId(null);
    setPreviewUrl(dataUrl);
    void runScanRequest({ data, mimeType });
  };

  const handleClaimPoints = () => {
    if (!scanResult || claimed || scanResult.total_points <= 0) return;
    const primaryItem = scanResult.items.find((i) => i.category !== "residu");
    const primaryStream: WasteStream = primaryItem?.category ?? "anorganik";
    const kgAmount = Number(
      (scanResult.total_diverted_gram / 1000).toFixed(2)
    );
    const materialLabel =
      scanResult.items
        .slice(0, 2)
        .map((i) => i.name)
        .join(" + ") || scanResult.summary;

    recordScanClaim(
      `Audit Scan: ${scanResult.items.length} Objek`,
      primaryStream,
      kgAmount,
      scanResult.total_points,
      kioskMode,
      materialLabel,
      currentScanSessionIdRef.current ?? undefined
    );
    setClaimed(true);
    setClaimBanner(
      `+${scanResult.total_points} Poin Hijau berhasil masuk ke Rapor Hijau & Dashboard!`
    );
  };

  const handleToggleKiosk = () => {
    const next = !kioskMode;
    setKioskOverride(next);
    if (next) {
      setQrSecondsLeft(60);
    }
  };

  const handleSendChat = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || chatLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: trimmed,
    };
    setChatHistory((prev) => [...prev, userMsg]);
    setChatInput("");
    setChatLoading(true);

    try {
      const res = await fetch("/api/scan/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          scanContext: scanResult,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { answer?: string };
        setChatHistory((prev) => [
          ...prev,
          {
            id: `l-${Date.now()}`,
            sender: "lumi",
            text:
              data.answer ??
              "Pastikan botol bersih sebelum disetor ke Bank Sampah terdekat.",
          },
        ]);
      }
    } catch {
      setChatHistory((prev) => [
        ...prev,
        {
          id: `l-${Date.now()}`,
          sender: "lumi",
          text: "Koneksi terganggu, tetapi Anda dapat langsung menyetor sampah bersih ke titik hijau di Peta Bantul.",
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleChatFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleSendChat(chatInput);
  };

  const activeDropPoint = scanResult?.recommended_actions.route_to_drop_point;
  const upcycleSuggestion = scanResult?.recommended_actions.suggest_3d_upcycle;
  const isLiveGemini =
    scanResult?.source === "gemini" || (cameraActive && geminiConfigured);

  const scanDecision = useMemo(
    () => (scanResult ? evaluateScanDecision(scanResult) : null),
    [scanResult]
  );

  const handleSelectCraftIdea = (idea: CraftIdeaOption) => {
    const payload: SelectedCraftSession = {
      material: idea.material,
      category: idea.category,
      categoryLabel: idea.categoryLabel,
      craftTitle: idea.craftTitle,
      difficulty: idea.difficulty,
      estimatedMinutes: idea.estimatedMinutes,
      modelPreset: idea.modelPreset,
    };

    try {
      window.sessionStorage.setItem(CRAFT_SESSION_KEY, JSON.stringify(payload));
    } catch {
      // Ignore sessionStorage restrictions
    }

    router.push(
      `/studio?material=${encodeURIComponent(idea.material)}&kategori=${encodeURIComponent(idea.category)}&judul=${encodeURIComponent(idea.craftTitle)}`
    );
  };

  // Determine 4-step pipeline progress index (0=Standby, 1=Deteksi, 2=Klasifikasi, 3=Selesai)
  const pipelineStepIndex = isAnalyzing
    ? cameraActive
      ? 1
      : 2
    : scanResult
    ? 3
    : cameraActive
    ? 1
    : 0;

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col px-4 sm:px-6 lg:px-8">
      {/* Clean Minimal Page Header */}
      <div className="mb-4 sm:mb-6">
        <h1 className="text-[28px] leading-[1.1] font-extrabold tracking-[-0.03em] text-[#0B1F18] sm:text-4xl lg:text-[40px]">
          {isPengelola
            ? "Audit Kualitas Setoran"
            : "Pemindai Sampah & Mode Kios"}
        </h1>
        <p className="mt-2 inline-flex items-center gap-2 text-xs font-medium text-[#1E3A34]/85 sm:text-[15px]">
          <span className="h-2 w-2 rounded-full bg-[#10B981]" />
          <span>Pilah Sampah Lebih Mudah Dengan AI</span>
        </p>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid flex-1 grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT COLUMN (8 Cols): Detached 3-Button Mode Bar + Clean Viewfinder + Compact 1-Row Log */}
        <div className="flex min-w-0 flex-col gap-3.5 sm:gap-5 lg:col-span-8">
          {/* Detached Horizontal 3-Button Input Mode Bar (Zero Overlap With Camera!) */}
          <div className="grid grid-cols-[1.15fr_1.15fr_0.9fr] gap-2 sm:flex sm:flex-wrap sm:items-center">
            <button
              type="button"
              onClick={() =>
                cameraActive ? stopCamera() : void startLiveCamera()
              }
              className={cn(
                "inline-flex h-10 cursor-pointer items-center justify-center gap-1 rounded-full border px-2 text-[11px] font-semibold whitespace-nowrap shadow-xs backdrop-blur-md transition-all active:scale-[0.98] sm:gap-1.5 sm:px-4 sm:text-xs",
                cameraActive
                  ? "border-[#0F5132] bg-[#0F5132] text-white shadow-sm"
                  : "border-white/80 bg-white/60 text-[#0B1F18] hover:bg-white/85"
              )}
            >
              <Video className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {cameraActive ? "Kamera Aktif" : "Kamera Live"}
              </span>
            </button>

            <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-1 rounded-full border border-white/80 bg-white/60 px-2 text-[11px] font-semibold whitespace-nowrap text-[#0B1F18] shadow-xs backdrop-blur-md transition-all hover:bg-white/85 active:scale-[0.98] sm:gap-1.5 sm:px-4 sm:text-xs">
              <Upload
                className="h-3.5 w-3.5 shrink-0 text-[#0F5132]"
                aria-hidden="true"
              />
              <span className="truncate">Upload Foto</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            {/* Sampel Popover Dropdown */}
            <div ref={sampleMenuRef} className="relative">
              <button
                type="button"
                aria-expanded={sampleMenuOpen}
                aria-haspopup="menu"
                onClick={() => setSampleMenuOpen((v) => !v)}
                className={cn(
                  "inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1 rounded-full border px-2 text-[11px] font-semibold whitespace-nowrap shadow-xs backdrop-blur-md transition-all active:scale-[0.98] sm:w-auto sm:gap-1.5 sm:px-4 sm:text-xs",
                  selectedPresetId || sampleMenuOpen
                    ? "border-[#0F5132] bg-[#0F5132] text-white shadow-sm"
                    : "border-white/80 bg-white/60 text-[#0B1F18] hover:bg-white/85"
                )}
              >
                <span className="truncate">
                  {selectedPresetId
                    ? SCAN_PRESETS.find((p) => p.id === selectedPresetId)
                        ?.shortLabel ?? "Sampel"
                    : "Sampel"}
                </span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 shrink-0 transition-transform duration-150",
                    sampleMenuOpen && "rotate-180"
                  )}
                  aria-hidden="true"
                />
              </button>

              {sampleMenuOpen && (
                <div
                  role="menu"
                  aria-label="Pilih sampel uji sampah"
                  className="absolute top-12 right-0 z-40 w-64 rounded-2xl border border-white/85 bg-white/95 p-2 shadow-[0_18px_40px_-12px_rgba(6,78,59,0.22)] backdrop-blur-xl"
                >
                  {SCAN_PRESETS.map((preset) => {
                    const activePreset =
                      !cameraActive && selectedPresetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        role="menuitem"
                        onClick={() => handleSelectPreset(preset.id)}
                        className={cn(
                          "flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors",
                          activePreset
                            ? "bg-emerald-50 text-[#0F5132]"
                            : "text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950"
                        )}
                      >
                        <span
                          className={cn(
                            "h-2.5 w-2.5 shrink-0 rounded-full",
                            preset.id === "clean_pet"
                              ? "bg-emerald-500"
                              : preset.id === "oily_cardboard"
                                ? "bg-rose-500"
                                : preset.id === "organic_food"
                                  ? "bg-lime-500"
                                  : "bg-amber-500"
                          )}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold sm:text-[13px]">
                            {preset.label}
                          </p>
                          <p className="truncate text-[11px] text-zinc-500">
                            {preset.shortLabel}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Clean Frosted Viewfinder Canvas (Zero Overlapping Controls) */}
          <div className="relative aspect-[6/5] min-h-[280px] w-full overflow-hidden rounded-3xl border border-white/70 bg-white/40 shadow-xl shadow-emerald-950/5 backdrop-blur-md sm:aspect-[16/10] lg:min-h-[440px] lg:flex-1">
            {/* Active State: Live Camera vs Uploaded/Preset Result vs Clean Standby */}
            {cameraActive ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />

                <div className="absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 sm:bottom-5">
                  <button
                    type="button"
                    onClick={captureCameraFrame}
                    className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-[#0F5132] px-5 text-xs font-semibold whitespace-nowrap text-white shadow-lg transition-all hover:bg-[#146C43] active:scale-[0.98] sm:h-11 sm:px-6 sm:text-sm"
                  >
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    <span>Jepret &amp; Audit AI</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-white/80 bg-white/90 px-4 text-xs font-semibold text-zinc-800 shadow-md backdrop-blur-md hover:bg-white sm:h-11 sm:px-5 sm:text-sm"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    <span>Tutup</span>
                  </button>
                </div>
              </>
            ) : previewUrl ? (
              <>
                {/* Top-Left Result Source Pill & Reset Button */}
                <div className="absolute top-3.5 left-3.5 z-30 flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] font-bold tracking-wider uppercase backdrop-blur-md sm:px-3.5 sm:py-1.5 sm:text-[10.5px]",
                      isLiveGemini
                        ? "border-emerald-300/60 bg-emerald-950/80 text-emerald-200"
                        : "border-amber-300/60 bg-amber-950/80 text-amber-200"
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        isAnalyzing
                          ? "animate-pulse bg-rose-400"
                          : isLiveGemini
                            ? "bg-emerald-400"
                            : "bg-amber-400"
                      )}
                    />
                    <span>
                      {isAnalyzing
                        ? "AUDITING AI..."
                        : isLiveGemini
                          ? "LIVE GEMINI VISION"
                          : "SIMULASI"}
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={handleResetScan}
                    className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border border-white/85 bg-white/90 px-3 text-[11px] font-semibold text-zinc-800 shadow-sm backdrop-blur-md transition-colors hover:bg-white sm:h-8 sm:px-3.5 sm:text-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pindai Ulang</span>
                  </button>
                </div>

                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt="Area pemindaian sampah AR"
                  className="h-full w-full object-cover"
                />

                {!isAnalyzing &&
                  scanResult?.items.map((item) => (
                    <ArBoundingBox key={item.id} item={item} />
                  ))}

                {/* AR Cut-Line Virtual Projection Overlay when material is Craftable (Condition A) */}
                {!isAnalyzing && scanDecision?.mode === "craftable" && (
                  <div
                    aria-hidden="true"
                    style={{
                      top: `${
                        scanDecision.primaryBbox[0] +
                        (scanDecision.primaryBbox[2] - scanDecision.primaryBbox[0]) * 0.36
                      }%`,
                      left: `${Math.max(4, scanDecision.primaryBbox[1] - 3)}%`,
                      width: `${Math.min(
                        92,
                        scanDecision.primaryBbox[3] - scanDecision.primaryBbox[1] + 6
                      )}%`,
                    }}
                    className="pointer-events-none absolute z-20 -translate-y-1/2"
                  >
                    <div className="relative flex items-center">
                      <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_8px_#F59E0B]" />
                      <span className="h-[2.5px] flex-1 border-t-2 border-dashed border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.8)]" />
                      <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_8px_#F59E0B]" />
                      <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-[#05241B]/90 px-2.5 py-0.5 text-[10px] font-bold whitespace-nowrap text-amber-300 shadow-md backdrop-blur-md">
                        <Scissors className="h-3 w-3" aria-hidden="true" />
                        Garis Potong AR
                      </span>
                    </div>
                  </div>
                )}
              </>
            ) : (
              /* STANDBY VIEW: Clean Crosshair + 4 Corner Brackets + Centered Frosted Prompt Card */
              <div className="relative flex h-full w-full items-center justify-center p-5 sm:p-6">
                {/* Subtle Optical Crosshair Lines */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-emerald-900/8"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-emerald-900/8"
                />

                {/* 4 Minimalist Corner Viewfinder Brackets */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-4 left-4 h-7 w-7 rounded-tl-lg border-t-2 border-l-2 border-emerald-900/35 sm:top-5 sm:left-5"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-4 right-4 h-7 w-7 rounded-tr-lg border-t-2 border-r-2 border-emerald-900/35 sm:top-5 sm:right-5"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-4 left-4 h-7 w-7 rounded-bl-lg border-b-2 border-l-2 border-emerald-900/35 sm:bottom-5 sm:left-5"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-4 bottom-4 h-7 w-7 rounded-br-lg border-r-2 border-b-2 border-emerald-900/35 sm:right-5 sm:bottom-5"
                />

                {/* Center Frosted Glass Prompt Card */}
                <div className="relative z-10 w-full max-w-[260px] rounded-3xl border border-white/85 bg-white/80 px-6 py-6 text-center shadow-[0_20px_48px_-16px_rgba(6,78,59,0.18)] backdrop-blur-xl sm:max-w-[320px] sm:px-8 sm:py-8">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50/90 text-[#0B1F18] sm:h-14 sm:w-14">
                    <Camera className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <p className="mt-3 text-base font-bold text-[#0B1F18] sm:mt-4 sm:text-lg">
                    Kamera Belum Aktif
                  </p>
                  <button
                    type="button"
                    onClick={() => void startLiveCamera()}
                    className="mt-4 inline-flex h-10 cursor-pointer items-center justify-center rounded-full bg-[#146C43] px-6 text-xs font-semibold text-white shadow-md shadow-emerald-950/15 transition-all hover:bg-[#0F5132] active:scale-[0.98] sm:mt-5 sm:h-11 sm:px-7 sm:text-sm"
                  >
                    Aktifkan Kamera
                  </button>
                </div>
              </div>
            )}

            {/* Analyzing Overlay */}
            {isAnalyzing && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-zinc-950/45 backdrop-blur-[2px]">
                <div className="inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-[#0B221B]/90 px-5 py-2.5 text-xs font-semibold text-white shadow-lg sm:text-sm">
                  <span className="h-2.5 w-2.5 animate-ping rounded-full bg-emerald-400" />
                  <span>Agen AI sedang mengaudit objek...</span>
                </div>
              </div>
            )}
          </div>

          {cameraError && (
            <div className="flex items-center gap-2 rounded-2xl border border-amber-300/80 bg-amber-50/85 px-4 py-3 text-xs font-medium text-[#B45309] backdrop-blur-md sm:text-sm">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{cameraError}</span>
            </div>
          )}

          {/* TWO-PATH RIVA AI SMART ROUTING DECISION PANEL */}
          {!isAnalyzing && scanDecision?.mode === "craftable" && (
            <section
              aria-labelledby="craft-ideas-heading"
              className="rounded-3xl border border-white bg-white/90 p-5 shadow-xl shadow-emerald-950/8 backdrop-blur-xl sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-[#0F5132]">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Layak Olah • Potensi Nilai Tambah Tinggi
                </span>
                <span className="rounded-full border border-emerald-900/10 bg-[#F4FAF7] px-3 py-1 text-[11px] font-semibold text-[#05241B]">
                  Bahan: {scanDecision.materialLabel}
                </span>
              </div>

              <h2
                id="craft-ideas-heading"
                className="mt-3 text-lg font-extrabold tracking-tight text-[#05241B] sm:text-xl"
              >
                Pilih Ide Karya Daur Ulang (4 Rekomendasi Riva AI)
              </h2>

              <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {scanDecision.ideas.map((idea) => (
                  <button
                    key={idea.id}
                    type="button"
                    onClick={() => handleSelectCraftIdea(idea)}
                    className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-emerald-950/10 bg-white p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-500/60 hover:shadow-md active:scale-[0.99]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10.5px] font-bold text-[#0F5132]">
                          <CraftCategoryIcon category={idea.category} />
                          <span>{idea.categoryLabel}</span>
                        </span>
                        <span className="tabular-metrics rounded-full bg-[#05241B] px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-300">
                          +{idea.points} Poin
                        </span>
                      </div>

                      <h3 className="mt-2.5 text-sm font-bold text-[#05241B] group-hover:text-[#0F5132]">
                        {idea.craftTitle}
                      </h3>
                      <p className="mt-1 line-clamp-1 text-xs text-zinc-600">
                        {idea.shortDescription}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-2.5 text-[11px]">
                      <span className="inline-flex items-center gap-1 font-medium text-zinc-500">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{idea.estimatedMinutes} Menit</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-[#0F5132]">
                        <span>Rakit 3D</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              <div className="mt-4 border-t border-zinc-100 pt-3 text-center sm:text-left">
                <Link
                  href={`/peta?jenis=anorganik&item=${encodeURIComponent(scanDecision.primaryItemName)}&berat=${scanDecision.estimatedWeightGram}&autoLocate=true`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5132] hover:underline"
                >
                  <span>
                    Tidak ingin merakit? Langsung setor ke Bank Sampah di Peta →
                  </span>
                </Link>
              </div>
            </section>
          )}

          {!isAnalyzing && scanDecision?.mode === "divert_only" && (
            <section
              aria-labelledby="smart-diversion-heading"
              className={cn(
                "rounded-3xl border bg-white/92 p-5 shadow-xl backdrop-blur-xl sm:p-6",
                scanDecision.severity === "amber"
                  ? "border-amber-300/80 shadow-amber-950/10"
                  : "border-rose-300/80 shadow-rose-950/10"
              )}
            >
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold",
                  scanDecision.severity === "amber"
                    ? "border-amber-200 bg-amber-50 text-amber-800"
                    : "border-rose-200 bg-rose-50 text-rose-800"
                )}
              >
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{scanDecision.badgeLabel}</span>
              </span>

              <h2
                id="smart-diversion-heading"
                className="mt-3 text-lg font-extrabold tracking-tight text-[#05241B] sm:text-xl"
              >
                {scanDecision.title}
              </h2>

              <p className="mt-1.5 text-xs leading-relaxed text-zinc-700 sm:text-sm">
                {scanDecision.reason}
              </p>

              <Link
                href={`/peta?jenis=${scanDecision.wasteKind}&item=${encodeURIComponent(scanDecision.primaryItemName)}&berat=${scanDecision.estimatedWeightGram}&autoLocate=true`}
                className={cn(
                  "mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl px-5 text-sm font-bold text-white shadow-lg transition-all active:scale-[0.99]",
                  scanDecision.severity === "amber"
                    ? "bg-[#D97706] shadow-amber-950/20 hover:bg-[#B45309]"
                    : "bg-[#DC2626] shadow-rose-950/20 hover:bg-[#B91C1C]"
                )}
              >
                <span>Alihkan &amp; Cari Titik Setor di Peta</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </section>
          )}

          {/* Live Agent Reasoning Log: Compact 1-Row Horizontal Stepper */}
          <section
            aria-labelledby="agent-reasoning-heading"
            className="rounded-2xl border border-white/80 bg-white/55 px-4 py-4 shadow-lg shadow-emerald-950/5 backdrop-blur-xl sm:px-6 sm:py-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="agent-reasoning-heading"
                className="text-sm font-bold text-[#0B1F18] sm:text-base"
              >
                Live Agent Reasoning Log
              </h2>

              {scanResult && (
                <button
                  type="button"
                  onClick={() => setShowStepDetails((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#0F5132] hover:text-emerald-950"
                >
                  <span>
                    {showStepDetails ? "Tutup detail" : "Lihat detail"}
                  </span>
                  {showStepDetails ? (
                    <ChevronUp className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between gap-1.5 overflow-x-auto [scrollbar-width:none]">
              {REASONING_PIPELINE_STEPS.map((label, idx) => {
                const isCurrent = pipelineStepIndex === idx;
                const isPassed = Boolean(scanResult) && idx < pipelineStepIndex;
                return (
                  <div
                    key={label}
                    className={cn(
                      "flex h-9 shrink-0 flex-1 items-center justify-center rounded-full border px-2 text-center text-[10.5px] font-semibold whitespace-nowrap transition-colors sm:h-10 sm:px-4 sm:text-xs",
                      isCurrent
                        ? "border-[#0B221B] bg-[#0B221B] text-white shadow-xs"
                        : isPassed
                          ? "border-emerald-300/80 bg-emerald-50/90 text-[#0F5132]"
                          : "border-white/80 bg-white/60 text-[#1E3A34]"
                    )}
                  >
                    {label}
                  </div>
                );
              })}
            </div>

            {scanResult && (
              <div className="mt-3.5 space-y-2.5">
                <p className="rounded-xl border border-white/70 bg-white/65 px-4 py-2.5 text-xs leading-relaxed text-[#1E3A34] sm:text-[13px]">
                  {scanResult.summary}
                </p>

                {showStepDetails && (
                  <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
                    {scanResult.agent_steps
                      .slice(0, visibleStepsCount)
                      .map((step) => (
                        <div
                          key={step.step}
                          className="rounded-xl border border-white/75 bg-white/70 px-3.5 py-2.5 text-xs"
                        >
                          <p className="font-mono font-bold text-[#0F5132]">
                            0{step.step} • {step.title}
                          </p>
                          <p className="mt-0.5 text-zinc-600">{step.detail}</p>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN (4 Cols): Compact Kios Panel + Tanya Maskot Lumi */}
        <div className="flex min-w-0 flex-col gap-4 sm:gap-5 lg:col-span-4">
          {/* CARD 1: Mode Kios Smart Bin & Hasil Audit */}
          <section className="flex flex-col rounded-2xl border border-white/80 bg-white/55 p-4 shadow-lg shadow-emerald-950/5 backdrop-blur-xl sm:p-6 lg:flex-1">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[15px] font-bold text-[#0B1F18] sm:text-base">
                  Mode Kios Smart Bin
                </p>
                <div className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-[#1E3A34]/75">
                  <span
                    className={cn(
                      "h-2 w-2 shrink-0 rounded-full",
                      kioskMode || scanResult
                        ? "bg-emerald-500"
                        : "bg-zinc-400"
                    )}
                  />
                  <span className="truncate">
                    {kioskMode
                      ? "Kios Aktif • Siap Pindai QR"
                      : scanResult
                        ? `${scanResult.items.length} Objek Terdeteksi`
                        : "Standby • Menunggu pemindaian"}
                  </span>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={kioskMode}
                aria-label="Aktifkan Mode Kios Smart Bin"
                onClick={handleToggleKiosk}
                className={cn(
                  "relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors active:scale-[0.96]",
                  kioskMode
                    ? "border-[#146C43] bg-[#146C43]"
                    : "border-[#0B221B] bg-[#0B221B]"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-5 w-5 rounded-full bg-white transition-transform",
                    kioskMode ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
            </div>

            {!scanResult && kioskMode && (
              <div className="mt-4 flex flex-col items-center rounded-2xl border border-white/80 bg-white/75 p-4 text-center backdrop-blur-md">
                <div className="flex w-full items-center justify-between text-[11px]">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0B1F18]">
                    <QrCode
                      className="h-3.5 w-3.5 text-[#0F5132]"
                      aria-hidden="true"
                    />
                    Dynamic QR Smart Bin
                  </span>
                  <span className="tabular-metrics font-mono font-bold text-[#D97706]">
                    {qrSecondsLeft} dtk
                  </span>
                </div>

                <div className="my-3 rounded-xl border border-emerald-900/10 bg-white p-2.5 shadow-xs">
                  <div className="grid grid-cols-9 gap-1">
                    {KIOSK_QR_MATRIX.map((filled, idx) => (
                      <span
                        key={idx}
                        className={cn(
                          "h-2 w-2 rounded-[2px]",
                          filled ? "bg-[#0B221B]" : "bg-transparent"
                        )}
                      />
                    ))}
                  </div>
                </div>

                <p className="text-[11.5px] leading-snug text-[#1E3A34]/80">
                  Aktifkan kamera atau pilih <strong>Sampel</strong> di atas
                  untuk memverifikasi setoran &amp; klaim Poin Hijau.
                </p>
              </div>
            )}

            {!scanResult && !kioskMode && (
              <div className="mt-5 hidden min-h-[140px] flex-1 items-center justify-center rounded-2xl border border-white/70 bg-white/50 px-6 text-center text-sm leading-relaxed text-[#1E3A34]/70 lg:flex">
                Aktifkan toggle Kios untuk QR dinamis atau pindai objek untuk
                melihat hasil audit di sini.
              </div>
            )}

            {scanResult && (
              <div className="mt-4 flex flex-1 flex-col justify-between space-y-3 border-t border-white/70 pt-4">
                <div className="space-y-2.5">
                  {scanResult.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-2.5 rounded-2xl border border-white/80 bg-white/70 p-3"
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span
                          className={cn(
                            "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border",
                            item.category === "organik" &&
                              "border-emerald-200 bg-emerald-50 text-[#15803D]",
                            item.category === "anorganik" &&
                              "border-amber-200 bg-amber-50 text-[#D97706]",
                            item.category === "residu" &&
                              "border-red-200 bg-red-50 text-[#DC2626]"
                          )}
                        >
                          {item.category === "organik" && (
                            <Leaf className="h-4 w-4" aria-hidden="true" />
                          )}
                          {item.category === "anorganik" && (
                            <Recycle className="h-4 w-4" aria-hidden="true" />
                          )}
                          {item.category === "residu" && (
                            <AlertTriangle
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                          )}
                        </span>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#0B1F18]">
                            {item.name}
                          </p>
                          <p className="tabular-metrics mt-0.5 text-[11px] text-zinc-600">
                            Est. {item.estimated_weight_gram} g •{" "}
                            {item.condition === "terkontaminasi"
                              ? "Terkontaminasi"
                              : item.condition === "perlu_bilas"
                                ? "Perlu Bilas"
                                : "Lolos Pilah"}
                          </p>
                        </div>
                      </div>

                      <span
                        className={cn(
                          "tabular-metrics shrink-0 rounded-full px-2.5 py-1 font-mono text-[11px] font-bold",
                          item.points_earned > 0
                            ? "bg-emerald-50 text-[#15803D]"
                            : "bg-red-50 text-[#DC2626]"
                        )}
                      >
                        {item.points_earned > 0
                          ? `+${item.points_earned} Poin`
                          : "0 Poin"}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="space-y-3 pt-1">
                  {kioskMode ? (
                    <div className="space-y-2.5 rounded-2xl border border-emerald-300/60 bg-emerald-50/70 p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          <Volume2
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#0F5132]"
                            aria-hidden="true"
                          />
                          <p className="text-xs leading-snug text-zinc-800">
                            {
                              scanResult.recommended_actions
                                .kiosk_voice_instruction
                            }
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            speakIndonesianInstruction(
                              scanResult.recommended_actions
                                .kiosk_voice_instruction
                            )
                          }
                          className="shrink-0 cursor-pointer rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#0F5132] hover:bg-emerald-50"
                        >
                          Ulangi
                        </button>
                      </div>

                      <div className="flex flex-col items-center rounded-xl border border-white/80 bg-white/95 p-3.5 text-center">
                        <div className="flex w-full items-center justify-between text-[11px]">
                          <span className="inline-flex items-center gap-1 font-semibold text-zinc-900">
                            <QrCode
                              className="h-3.5 w-3.5 text-[#0F5132]"
                              aria-hidden="true"
                            />
                            Dynamic QR Code
                          </span>
                          <span className="tabular-metrics font-mono font-bold text-[#D97706]">
                            {qrSecondsLeft} dtk
                          </span>
                        </div>

                        <div className="my-2.5 rounded-lg border border-zinc-200 bg-[#FAFAFA] p-2">
                          <div className="grid grid-cols-9 gap-1">
                            {KIOSK_QR_MATRIX.map((filled, idx) => (
                              <span
                                key={idx}
                                className={cn(
                                  "h-2 w-2 rounded-[2px]",
                                  filled ? "bg-zinc-900" : "bg-transparent"
                                )}
                              />
                            ))}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={claimed || scanResult.total_points === 0}
                          onClick={handleClaimPoints}
                          className="inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-full bg-[#146C43] px-4 text-xs font-semibold text-white transition-all hover:bg-[#0F5132] disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500"
                        >
                          {claimed
                            ? "Poin Hijau Sudah Diklaim"
                            : scanResult.total_points > 0
                              ? `Klaim +${scanResult.total_points} Poin Hijau`
                              : "Residu (0 Poin)"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={claimed || scanResult.total_points === 0}
                      onClick={handleClaimPoints}
                      className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#146C43] px-5 text-sm font-semibold text-white shadow-md transition-all hover:bg-[#0F5132] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {claimed
                          ? "Sudah Diklaim ke Rapor Hijau"
                          : scanResult.total_points > 0
                            ? `Klaim +${scanResult.total_points} Poin Hijau`
                            : "Residu Terkontaminasi (0 Poin)"}
                      </span>
                    </button>
                  )}

                  {claimBanner && (
                    <div
                      role="status"
                      className="rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2.5 text-xs font-semibold text-[#0F5132]"
                    >
                      {claimBanner}
                    </div>
                  )}

                  {activeDropPoint && (
                    <div className="space-y-2 pt-0.5">
                      <Link
                        href={`/peta?target=${activeDropPoint.locationId}`}
                        className="inline-flex h-10 w-full items-center justify-between rounded-xl border border-white/80 bg-white/75 px-3.5 text-xs font-semibold text-[#0B1F18] transition-colors hover:border-emerald-300 hover:bg-emerald-50/80"
                      >
                        <span className="inline-flex items-center gap-2 truncate">
                          <MapPin
                            className="h-4 w-4 shrink-0 text-[#0F5132]"
                            aria-hidden="true"
                          />
                          <span className="truncate">
                            Lihat Rute Setor di Peta
                          </span>
                        </span>
                        <span className="tabular-metrics shrink-0 font-mono text-[11px] text-[#0F5132]">
                          {activeDropPoint.distanceKm} km
                        </span>
                      </Link>

                      {upcycleSuggestion && (
                        <Link
                          href="/studio"
                          className="inline-flex h-10 w-full items-center justify-between rounded-xl border border-white/80 bg-white/75 px-3.5 text-xs font-semibold text-[#0B1F18] transition-colors hover:border-amber-300 hover:bg-amber-50/80"
                        >
                          <span className="inline-flex items-center gap-2 truncate">
                            <Box
                              className="h-4 w-4 shrink-0 text-amber-600"
                              aria-hidden="true"
                            />
                            <span className="truncate">Buka Studio Rakit 3D</span>
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-amber-700">
                            {upcycleSuggestion.wasteType}
                          </span>
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* CARD 2: Tanya Riva AI */}
          <section
            aria-labelledby="chat-lumi-heading"
            className="flex flex-1 flex-col justify-between rounded-2xl border border-white/80 bg-white/55 p-4 shadow-lg shadow-emerald-950/5 backdrop-blur-xl sm:p-6"
          >
            <div>
              <div className="flex items-center gap-3.5">
                <div className="relative h-14 w-14 shrink-0 sm:h-16 sm:w-16">
                  <Image
                    src="/images/mascot-wakeup-on.png"
                    alt="Asisten Riva DAURIVA"
                    width={64}
                    height={64}
                    unoptimized
                    draggable={false}
                    className="h-full w-full object-contain select-none"
                  />
                </div>
                <div className="min-w-0">
                  <h2
                    id="chat-lumi-heading"
                    className="text-base font-bold text-[#0B1F18]"
                  >
                    Tanya Riva AI
                  </h2>
                  <p className="mt-0.5 text-xs leading-snug text-[#1E3A34]/75 sm:text-[13px]">
                    Copilot DAURIVA — tanya cara bilas, rakit 3D, atau setor Bantul.
                  </p>
                </div>
              </div>

              {/* 4 Clean Quick Suggestion Chips */}
              <div className="mt-4 flex flex-wrap gap-2">
                {QUICK_LUMI_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void handleSendChat(q)}
                    className="cursor-pointer rounded-full border border-white/80 bg-white/65 px-3.5 py-1.5 text-xs font-medium text-[#1E3A34] transition-colors hover:border-emerald-300 hover:bg-white/90 hover:text-emerald-950"
                  >
                    {q}
                  </button>
                ))}
              </div>

              {/* Conversation History Appears Only Once User Chats */}
              {(chatHistory.length > 0 || chatLoading) && (
                <div className="mt-4 max-h-52 space-y-2 overflow-y-auto pr-1">
                  {chatHistory.map((msg) => (
                    <div
                      key={msg.id}
                      className={cn(
                        "rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed sm:text-[13px]",
                        msg.sender === "user"
                          ? "ml-6 bg-[#146C43] text-white"
                          : "mr-4 border border-white/80 bg-white/80 text-[#0B1F18]"
                      )}
                    >
                      {msg.text}
                    </div>
                  ))}
                  {chatLoading && (
                    <div className="mr-6 rounded-2xl border border-white/80 bg-white/75 px-3.5 py-2.5 text-xs text-zinc-600">
                      Riva sedang mengetik...
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Dark Rounded Chat Input Bar */}
            <form
              onSubmit={handleChatFormSubmit}
              className="mt-5 flex items-center gap-2 rounded-full bg-[#0B221B] px-4 py-2 shadow-sm"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Tanya Riva soal pilah sampah..."
                className="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-white placeholder:text-emerald-100/50 focus:outline-none"
              />
              <button
                type="submit"
                disabled={chatLoading || !chatInput.trim()}
                aria-label="Kirim pertanyaan ke Riva"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-emerald-300 transition-colors hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}

function CraftCategoryIcon({ category }: { category: CraftIdeaCategory }) {
  if (category === "fungsional") {
    return <Wrench className="h-3.5 w-3.5" aria-hidden="true" />;
  }
  if (category === "kebun") {
    return <Sprout className="h-3.5 w-3.5" aria-hidden="true" />;
  }
  if (category === "dekorasi") {
    return <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />;
  }
  return <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />;
}

function ArBoundingBox({ item }: { item: ScanDetectedItem }) {
  const [ymin, xmin, ymax, xmax] = item.bbox;
  const top = `${ymin}%`;
  const left = `${xmin}%`;
  const height = `${Math.max(10, ymax - ymin)}%`;
  const width = `${Math.max(12, xmax - xmin)}%`;

  const isOrganik = item.category === "organik";
  const isAnorganik = item.category === "anorganik";

  const boxBorder = isOrganik
    ? "border-[#22C55E] bg-[#22C55E]/12"
    : isAnorganik
    ? "border-[#D97706] bg-[#D97706]/14"
    : "border-[#DC2626] bg-[#DC2626]/16";

  const badgeBg = isOrganik
    ? "bg-[#15803D] text-white"
    : isAnorganik
    ? "bg-[#D97706] text-white"
    : "bg-[#DC2626] text-white";

  const badgeText = isOrganik
    ? "Organik • Lolos"
    : isAnorganik
    ? `Anorganik • +${item.points_earned} Poin`
    : "Terkontaminasi • Residu";

  return (
    <div
      style={{ top, left, height, width }}
      className={cn(
        "pointer-events-none absolute z-10 rounded-xl border-2 transition-all duration-300",
        boxBorder
      )}
    >
      <span
        className={cn(
          "absolute top-1 left-1 max-w-[165px] truncate rounded-md px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider uppercase sm:-top-6 sm:left-0 sm:max-w-[205px] sm:px-2 sm:text-[10px]",
          badgeBg
        )}
      >
        {badgeText}
      </span>
    </div>
  );
}
