"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Award,
  Box,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Leaf,
  Lock,
  MapPin,
  Package,
  Recycle,
  RotateCcw,
  ScanLine,
  Upload,
  Video,
  Volume2,
  X,
} from "lucide-react";
import { FloatingIdleTrash } from "@/components/scan/FloatingIdleTrash";
import { ScanSmartBottomCard } from "@/components/scan/ScanSmartBottomCard";
import {
  SelectiveUpcyclePanel,
  type SelectiveUiState,
} from "@/components/scan/SelectiveUpcyclePanel";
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
  BaseModelSlug,
  CraftIdeaCategory,
  R3Category,
  RecommendUpcycleResponse,
  ScanAgentResponse,
  ScanDetectedItem,
  ScanPresetId,
  SelectedCraftSession,
  UpcycleModelPreset,
  UpcycleRecommendation,
  WasteStream,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const REASONING_PIPELINE_STEPS = [
  "1. Input",
  "2. Deteksi",
  "3. Klasifikasi",
  "4. Selesai",
] as const;

const R3_BADGE_CONFIG: Record<
  R3Category,
  { label: string; dotClass: string; pillClass: string }
> = {
  REUSE: {
    label: "REUSE • Guna Ulang",
    dotClass: "bg-emerald-500",
    pillClass: "border-emerald-200/80 bg-emerald-50/90 text-emerald-800",
  },
  RECYCLE: {
    label: "RECYCLE • Daur Ulang",
    dotClass: "bg-sky-500",
    pillClass: "border-sky-200/80 bg-sky-50/90 text-sky-800",
  },
  REDUCE: {
    label: "REDUCE • Kurangi",
    dotClass: "bg-rose-500",
    pillClass: "border-rose-200/80 bg-rose-50/90 text-rose-800",
  },
};

function speakIndonesianInstruction(text: string): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "id-ID";
    utterance.rate = 1.02;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore browser speech synthesis restrictions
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

function captureVideoFrameDataUrl(
  video: HTMLVideoElement,
  maxDim: number,
  quality: number
): string | null {
  if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return null;
  }
  const longest = Math.max(video.videoWidth, video.videoHeight);
  const scale = longest > maxDim ? maxDim / longest : 1;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
  canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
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

function mapCategoryLabelToKey(label: string): CraftIdeaCategory {
  const lower = label.toLowerCase();
  if (lower.includes("kebun") || lower.includes("hidroponik")) return "kebun";
  if (lower.includes("hiasan") || lower.includes("dekorasi")) return "dekorasi";
  if (lower.includes("kriya") || lower.includes("edukasi")) return "kriya";
  return "fungsional";
}

function parseMinutesFromEstimate(raw: string): number {
  const match = raw.match(/\d+/);
  if (!match?.[0]) return 15;
  const parsed = Number.parseInt(match[0], 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 15;
}

export function ScanWorkspace() {
  const router = useRouter();
  const {
    locations,
    recordScanTelemetry,
    recordScanClaim,
    setLastScannedMaterials,
    setUpcycleContext,
    setActiveScanContext,
  } = useAppState();
  const { isPengelola } = useRole();

  const currentScanSessionIdRef = useRef<string | null>(null);
  const autoScanInFlightRef = useRef<boolean>(false);
  const cameraActiveRef = useRef<boolean>(false);

  const [selectedPresetId, setSelectedPresetId] =
    useState<ScanPresetId | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<ScanAgentResponse | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean>(false);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [visibleStepsCount, setVisibleStepsCount] = useState<number>(0);
  const [showStepDetails, setShowStepDetails] = useState<boolean>(false);

  const [sampleMenuOpen, setSampleMenuOpen] = useState<boolean>(false);
  const sampleMenuRef = useRef<HTMLDivElement>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [autoScanEnabled, setAutoScanEnabled] = useState<boolean>(true);
  const [voiceGuidanceEnabled, setVoiceGuidanceEnabled] = useState<boolean>(true);
  const [isAutoPolling, setIsAutoPolling] = useState<boolean>(false);
  const [wasLiveCameraScan, setWasLiveCameraScan] = useState<boolean>(false);
  const [claimed, setClaimed] = useState<boolean>(false);
  const [claimBanner, setClaimBanner] = useState<string | null>(null);

  const [selectiveState, setSelectiveState] =
    useState<SelectiveUiState>("IDLE");
  const [selectedCategory, setSelectedCategory] =
    useState<string>("Semua Fungsi");
  const [availableTools, setAvailableTools] = useState<string[]>(["Gunting"]);
  const [customNotes, setCustomNotes] = useState<string>("");
  const [selectiveResponse, setSelectiveResponse] =
    useState<RecommendUpcycleResponse | null>(null);
  const [showResiduEducation, setShowResiduEducation] =
    useState<boolean>(false);
  const [sessionStats, setSessionStats] = useState<{
    scanCount: number;
    totalWeightGram: number;
    totalPoints: number;
  }>({
    scanCount: 0,
    totalWeightGram: 0,
    totalPoints: 0,
  });

  useEffect(() => {
    cameraActiveRef.current = cameraActive;
  }, [cameraActive]);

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
    cameraActiveRef.current = false;
    setCameraActive(false);
    setIsAutoPolling(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore speech synthesis cleanup errors
        }
      }
    };
  }, [stopCamera]);

  useEffect(() => {
    if (!scanResult) return;
    const total = scanResult.agent_steps.length;
    if (visibleStepsCount >= total) return;
    const t = setTimeout(() => {
      setVisibleStepsCount((c) => Math.min(total, c + 1));
    }, 180);
    return () => clearTimeout(t);
  }, [scanResult, visibleStepsCount]);

  useEffect(() => {
    let active = true;
    fetch("/api/scan")
      .then((res) => (res.ok ? res.json() : null))
      .then((info: { geminiConfigured?: boolean } | null) => {
        if (active && info && typeof info.geminiConfigured === "boolean") {
          setGeminiConfigured(info.geminiConfigured);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!voiceGuidanceEnabled || !scanResult) return;
    speakIndonesianInstruction(
      scanResult.recommended_actions.kiosk_voice_instruction
    );
  }, [voiceGuidanceEnabled, scanResult]);

  const applyScanOutcome = useCallback(
    (result: ScanAgentResponse) => {
      const decision = evaluateScanDecision(result);
      setScanResult(result);
      setActiveScanContext(result);
      setVisibleStepsCount(1);
      setShowResiduEducation(false);
      setSelectiveResponse(null);
      setSelectiveState(
        decision.mode === "craftable" ? "SELECTING_TOOLS" : "IDLE"
      );

      const totalSessionGram = result.items.reduce(
        (sum, item) => sum + item.estimated_weight_gram,
        0
      );
      setSessionStats((prev) => ({
        scanCount: prev.scanCount + 1,
        totalWeightGram: prev.totalWeightGram + totalSessionGram,
        totalPoints: prev.totalPoints + result.total_points,
      }));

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
        isKiosk: false,
      });
    },
    [recordScanTelemetry, setActiveScanContext, setLastScannedMaterials]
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

  useEffect(() => {
    if (!cameraActive || !autoScanEnabled || scanResult) return;

    const runAutoFrameCheck = async () => {
      if (autoScanInFlightRef.current || !cameraActiveRef.current) return;
      const video = videoRef.current;
      if (!video) return;

      const frameUrl = captureVideoFrameDataUrl(video, 960, 0.78);
      if (!frameUrl) return;

      const { data, mimeType } = stripDataUrlHeader(frameUrl);
      autoScanInFlightRef.current = true;
      setIsAutoPolling(true);

      try {
        const res = await fetch("/api/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            data,
            mimeType,
            locations,
            autoScan: true,
          }),
        });

        if (!res.ok || !cameraActiveRef.current) return;

        const payload = (await res.json()) as Partial<ScanAgentResponse> & {
          detected?: boolean;
        };

        if (
          payload.detected === false ||
          !Array.isArray(payload.items) ||
          payload.items.length === 0
        ) {
          return;
        }

        stopCamera();
        setSelectedPresetId(null);
        setWasLiveCameraScan(true);
        setPreviewUrl(frameUrl);
        setClaimed(false);
        setClaimBanner(null);
        applyScanOutcome(payload as ScanAgentResponse);
      } catch {
        // Silently continue live camera polling
      } finally {
        autoScanInFlightRef.current = false;
        setIsAutoPolling(false);
      }
    };

    const initialTimer = setTimeout(() => {
      void runAutoFrameCheck();
    }, 1200);
    const intervalId = setInterval(() => {
      void runAutoFrameCheck();
    }, 3000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(intervalId);
    };
  }, [
    cameraActive,
    autoScanEnabled,
    scanResult,
    locations,
    stopCamera,
    applyScanOutcome,
  ]);

  const clearScanResults = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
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
    setSelectiveState("IDLE");
    setSelectiveResponse(null);
    setShowResiduEducation(false);
    setUpcycleContext(null);
    setActiveScanContext(null);
  }, [setActiveScanContext, setUpcycleContext]);

  const handleResetScan = () => {
    stopCamera();
    setWasLiveCameraScan(false);
    clearScanResults();
  };

  const startLiveCamera = useCallback(async () => {
    setSampleMenuOpen(false);
    setCameraError(null);
    setSelectedPresetId(null);
    setPreviewUrl(null);
    setScanResult(null);
    setClaimed(false);
    setClaimBanner(null);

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
      cameraActiveRef.current = true;
      setCameraActive(true);
      setWasLiveCameraScan(true);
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
  }, []);

  const handleScanNextItem = () => {
    const shouldReopenCamera = wasLiveCameraScan || cameraActive;
    clearScanResults();
    if (shouldReopenCamera) {
      void startLiveCamera();
    }
  };

  const handleSelectPreset = useCallback(
    (presetId: ScanPresetId) => {
      stopCamera();
      setWasLiveCameraScan(false);
      setSampleMenuOpen(false);
      setCameraError(null);
      const found =
        SCAN_PRESETS.find((p) => p.id === presetId) ?? SCAN_PRESETS[0]!;
      setSelectedPresetId(presetId);
      setPreviewUrl(found.imageUrl);
      void runScanRequest({ presetId });
    },
    [runScanRequest, stopCamera]
  );

  useEffect(() => {
    const handleQuickSampleEvent = (e: Event) => {
      const detail = (e as CustomEvent<{ presetId?: ScanPresetId }>).detail;
      if (detail?.presetId) {
        handleSelectPreset(detail.presetId);
      }
    };
    window.addEventListener("dauriva:quick-sample", handleQuickSampleEvent);
    return () => {
      window.removeEventListener("dauriva:quick-sample", handleQuickSampleEvent);
    };
  }, [handleSelectPreset]);

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCamera();
    setWasLiveCameraScan(false);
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

  const captureCameraFrame = () => {
    const video = videoRef.current;
    if (!video) return;
    const dataUrl = captureVideoFrameDataUrl(video, 1280, 0.85);
    if (!dataUrl) return;
    const { data, mimeType } = stripDataUrlHeader(dataUrl);
    stopCamera();
    setSelectedPresetId(null);
    setWasLiveCameraScan(true);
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
      false,
      materialLabel,
      currentScanSessionIdRef.current ?? undefined
    );
    setClaimed(true);
    setClaimBanner(
      `+${scanResult.total_points} Poin Hijau berhasil masuk ke Rapor Hijau & Dashboard!`
    );
  };

  const activeDropPoint = scanResult?.recommended_actions.route_to_drop_point;
  const upcycleSuggestion = scanResult?.recommended_actions.suggest_3d_upcycle;
  const isLiveGemini =
    scanResult?.source === "gemini" || (cameraActive && geminiConfigured);

  const scanDecision = useMemo(
    () => (scanResult ? evaluateScanDecision(scanResult) : null),
    [scanResult]
  );

  useEffect(() => {
    if (scanDecision?.mode !== "craftable") {
      setUpcycleContext(null);
      return;
    }
    setUpcycleContext({
      detectedObject: scanDecision.materialLabel,
      selectedCategory,
      availableTools,
      customNotes,
      selectedRecommendation: null,
    });
  }, [
    scanDecision,
    selectedCategory,
    availableTools,
    customNotes,
    setUpcycleContext,
  ]);

  const handleToggleTool = (tool: string) => {
    setAvailableTools((prev) =>
      prev.includes(tool) ? prev.filter((t) => t !== tool) : [...prev, tool]
    );
  };

  const handleFetchSelectiveIdeas = async (skipFilter: boolean) => {
    if (scanDecision?.mode !== "craftable") return;
    setSelectiveState("LOADING_AI");
    try {
      const res = await fetch("/api/recommend-upcycle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          detectedObject: scanDecision.materialLabel,
          category: skipFilter ? "Semua Fungsi" : selectedCategory,
          availableTools,
          customNotes,
          skipFilter,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as RecommendUpcycleResponse;
        setSelectiveResponse(data);
        setSelectiveState("SHOWING_RESULTS");
        return;
      }
      setSelectiveState("SELECTING_TOOLS");
    } catch {
      setSelectiveState("SELECTING_TOOLS");
    }
  };

  const handleSelectRecommendation = (rec: UpcycleRecommendation) => {
    const material =
      scanDecision?.mode === "craftable"
        ? scanDecision.materialLabel
        : "Botol Plastik PET";
    const categoryKey = mapCategoryLabelToKey(rec.kategori);
    const payload: SelectedCraftSession = {
      material,
      category: categoryKey,
      categoryLabel: rec.kategori,
      craftTitle: rec.judul,
      difficulty: "Mudah",
      estimatedMinutes: parseMinutesFromEstimate(rec.estimasi_waktu),
      modelPreset: mapSlugToPreset(rec.base_model_slug),
      baseModelSlug: rec.base_model_slug,
      visualVariant: rec.visual_variant,
      customSteps: rec.steps,
      usedTools: rec.alat_terpakai,
      matchBadge: rec.badge_kecocokan,
      bonusPoints: rec.poin_hijau,
      customNotes,
    };

    setUpcycleContext({
      detectedObject: material,
      selectedCategory,
      availableTools,
      customNotes,
      selectedRecommendation: rec,
    });

    try {
      window.sessionStorage.setItem(CRAFT_SESSION_KEY, JSON.stringify(payload));
    } catch {
      // Ignore sessionStorage restrictions
    }

    router.push(
      `/studio?material=${encodeURIComponent(material)}&kategori=${encodeURIComponent(categoryKey)}&judul=${encodeURIComponent(rec.judul)}&slug=${encodeURIComponent(rec.base_model_slug)}`
    );
  };

  const pipelineStepIndex = isAnalyzing
    ? cameraActive
      ? 1
      : 2
    : scanResult
      ? 3
      : cameraActive
        ? 1
        : 0;

  const autoScanStatusLabel = scanResult
    ? "Objek Terkunci"
    : isAutoPolling
      ? "Memindai Objek di Kamera..."
      : cameraActive && autoScanEnabled
        ? "Memindai Objek di Kamera..."
        : cameraActive
          ? "Mode Jepret Manual"
          : "Kamera Siaga";

  const autoScanSubtitle = scanResult
    ? `Objek Terkunci • ${scanResult.items.length} Objek Terdeteksi`
    : autoScanEnabled
      ? `${cameraActive ? "Kamera Aktif" : "Kamera Siaga"} • Auto-Scan Aktif (3d)`
      : "Auto-Scan Nonaktif • Mode Jepret Manual";

  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col px-3.5 pb-4 sm:px-6 sm:pb-5 lg:px-8 lg:pb-0 xl:max-w-[1140px] min-[1400px]:max-w-[1240px] 2xl:max-w-[1340px]">
      <div className="mb-3 flex flex-col gap-2.5 lg:mb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] leading-[1.1] font-extrabold tracking-[-0.03em] text-zinc-900 sm:text-[28px] lg:text-[32px]">
            {isPengelola
              ? "Audit Kualitas Setoran"
              : "Pemindai Sampah Otomatis AI"}
          </h1>
          <p className="mt-1 text-xs font-medium text-zinc-600 sm:text-[13px] [@media(min-height:860px)]:text-sm">
            Pilah Sampah Lebih Mudah Dengan AI &amp; Prinsip 3R
          </p>
          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-900/12 bg-white/95 px-3 py-1 text-[11px] font-semibold text-zinc-700 shadow-2xs">
            <Award className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            <span>Klasifikasi 3R: Reduce • Reuse • Recycle</span>
          </span>
        </div>

        <div className="grid grid-cols-[1.15fr_1.15fr_0.9fr] gap-2 sm:flex sm:flex-wrap sm:items-center">
          <button
            type="button"
            onClick={() =>
              cameraActive ? stopCamera() : void startLiveCamera()
            }
            className={cn(
              "inline-flex h-9 [@media(min-height:860px)]:h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-semibold whitespace-nowrap shadow-2xs transition-colors active:scale-[0.98] sm:px-3.5 sm:text-xs [@media(min-height:860px)]:px-4 [@media(min-height:860px)]:text-[13px]",
              cameraActive
                ? "border-emerald-700 bg-emerald-700 text-white"
                : "border-emerald-900/12 bg-white text-zinc-700 hover:bg-emerald-50/50"
            )}
          >
            <Video className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {cameraActive ? "Kamera Aktif" : "Kamera Live"}
            </span>
          </button>

          <label className="inline-flex h-9 [@media(min-height:860px)]:h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-900/12 bg-white px-2.5 text-[11px] font-semibold whitespace-nowrap text-zinc-700 shadow-2xs transition-colors hover:bg-emerald-50/50 active:scale-[0.98] sm:px-3.5 sm:text-xs [@media(min-height:860px)]:px-4 [@media(min-height:860px)]:text-[13px]">
            <Upload
              className="h-3.5 w-3.5 shrink-0 text-zinc-600"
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

          <div ref={sampleMenuRef} className="relative">
            <button
              type="button"
              aria-expanded={sampleMenuOpen}
              aria-haspopup="menu"
              onClick={() => setSampleMenuOpen((v) => !v)}
              className={cn(
                "inline-flex h-9 [@media(min-height:860px)]:h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-semibold whitespace-nowrap shadow-2xs transition-colors active:scale-[0.98] sm:w-auto sm:px-3.5 sm:text-xs [@media(min-height:860px)]:px-4 [@media(min-height:860px)]:text-[13px]",
                selectedPresetId || sampleMenuOpen
                  ? "border-emerald-700 bg-emerald-700 text-white"
                  : "border-emerald-900/12 bg-white text-zinc-700 hover:bg-emerald-50/50"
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
                className="absolute top-11 right-0 z-40 w-64 rounded-2xl border border-emerald-900/12 bg-white p-1.5 shadow-lg"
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
                        "flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors",
                        activePreset
                          ? "bg-emerald-50 text-emerald-900"
                          : "text-zinc-700 hover:bg-emerald-50/50 hover:text-zinc-900"
                      )}
                    >
                      <span
                        className={cn(
                          "h-1.5 w-1.5 shrink-0 rounded-full",
                          preset.id === "clean_pet" ||
                            preset.id === "clean_cardboard"
                            ? "bg-emerald-500"
                            : preset.id === "oily_cardboard" ||
                                preset.id === "sachet_residu"
                              ? "bg-rose-500"
                              : "bg-sky-500"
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
      </div>

      <div className="grid flex-1 grid-cols-1 gap-3.5 sm:gap-4 [@media(min-height:860px)]:gap-5 lg:grid-cols-12 lg:items-start">
        <div className="flex min-w-0 flex-col gap-3 [@media(min-height:860px)]:gap-4 lg:col-span-8">
          <div className="rounded-3xl border border-emerald-900/12 bg-white p-2.5 shadow-sm sm:p-3">
            <div className="relative aspect-[6/5] min-h-[240px] w-full overflow-hidden rounded-2xl border border-emerald-900/10 bg-[#DFF3EA]/90 sm:aspect-[16/10] lg:aspect-auto lg:h-[clamp(280px,calc(100dvh_-_440px),470px)] [@media(min-height:860px)]:h-[clamp(350px,calc(100dvh_-_505px),490px)]">
            {cameraActive ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />

                <div className="absolute top-3.5 left-3.5 z-30">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-zinc-900/85 px-3 py-1.5 font-mono text-[10.5px] font-medium tracking-wide text-white backdrop-blur-sm">
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        autoScanEnabled
                          ? "animate-pulse bg-emerald-400"
                          : "bg-amber-400"
                      )}
                    />
                    <span>
                      {autoScanEnabled
                        ? isAutoPolling
                          ? "MEMINDAI OBJEK DI KAMERA..."
                          : "AUTO-SCAN LIVE AKTIF (3D)"
                        : "MODE JEPRET MANUAL"}
                    </span>
                  </span>
                </div>

                <div className="absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 sm:bottom-5">
                  <button
                    type="button"
                    onClick={captureCameraFrame}
                    className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-emerald-700 px-5 text-xs font-semibold whitespace-nowrap text-white shadow-xs transition-colors hover:bg-emerald-800 active:scale-[0.98] sm:h-11 sm:px-6 sm:text-sm"
                  >
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {autoScanEnabled ? "Jepret Manual" : "Jepret & Audit AI"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-4 text-xs font-semibold text-zinc-800 shadow-xs hover:bg-zinc-50 sm:h-11 sm:px-5 sm:text-sm"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    <span>Tutup</span>
                  </button>
                </div>
              </>
            ) : previewUrl ? (
              <>
                <div className="absolute top-3.5 left-3.5 z-30 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-zinc-900/85 px-3 py-1 font-mono text-[10px] font-medium tracking-wider text-white uppercase backdrop-blur-sm sm:px-3.5 sm:py-1.5 sm:text-[10.5px]">
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        isAnalyzing
                          ? "animate-pulse bg-amber-400"
                          : scanDecision?.mode === "craftable"
                            ? "bg-emerald-400"
                            : scanDecision?.mode === "divert_only"
                              ? scanDecision.wasteKind === "organik"
                                ? "bg-blue-400"
                                : "bg-red-400"
                              : isLiveGemini
                                ? "bg-emerald-400"
                                : "bg-amber-400"
                      )}
                    />
                    <span>
                      {isAnalyzing
                        ? "AUDITING AI..."
                        : scanDecision?.mode === "craftable"
                          ? "OBJEK TERKUNCI • LAYAK DAUR ULANG"
                          : scanDecision?.mode === "divert_only"
                            ? scanDecision.wasteKind === "organik"
                              ? "OBJEK TERKUNCI • ORGANIK / KOMPOS"
                              : "OBJEK TERKUNCI • RESIDU / TIDAK LAYAK DIY"
                            : isLiveGemini
                              ? "OBJEK TERKUNCI • AI VISION"
                              : "SIMULASI"}
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={handleResetScan}
                    className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-zinc-900/85 px-3 text-[11px] font-medium text-white backdrop-blur-sm transition-colors hover:bg-zinc-900 sm:h-8 sm:px-3.5 sm:text-xs"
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
                      <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(245,158,11,0.75)]" />
                      <span className="h-[2px] flex-1 border-t-2 border-dashed border-amber-400/90" />
                      <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(245,158,11,0.75)]" />
                      <span className="ml-2 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-zinc-900/85 px-2.5 py-0.5 text-[10px] font-medium whitespace-nowrap text-white backdrop-blur-sm">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                        <span>Garis Potong AR</span>
                      </span>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="relative flex h-full w-full items-center justify-center p-5 sm:p-6">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-zinc-300/60"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-zinc-300/60"
                />

                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-4 left-4 h-7 w-7 rounded-tl-lg border-t-2 border-l-2 border-emerald-600/35 sm:top-5 sm:left-5"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-4 right-4 h-7 w-7 rounded-tr-lg border-t-2 border-r-2 border-emerald-600/35 sm:top-5 sm:right-5"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-4 left-4 h-7 w-7 rounded-bl-lg border-b-2 border-l-2 border-emerald-600/35 sm:bottom-5 sm:left-5"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-4 bottom-4 h-7 w-7 rounded-br-lg border-r-2 border-b-2 border-emerald-600/35 sm:right-5 sm:bottom-5"
                />

                <FloatingIdleTrash onSelectSample={handleSelectPreset} />

                <div className="relative z-10 w-full max-w-[250px] rounded-2xl border border-emerald-900/12 bg-white px-5 py-4 text-center shadow-md shadow-emerald-950/8 sm:max-w-[290px] sm:px-6 sm:py-5 [@media(min-height:860px)]:max-w-[340px] [@media(min-height:860px)]:px-8 [@media(min-height:860px)]:py-7">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-200/80 bg-emerald-50 text-emerald-700 sm:h-12 sm:w-12 [@media(min-height:860px)]:h-14 [@media(min-height:860px)]:w-14">
                    <Camera className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                  </div>
                  <p className="mt-2.5 text-base font-bold text-zinc-900 sm:mt-3 sm:text-lg [@media(min-height:860px)]:text-xl">
                    Kamera Belum Aktif
                  </p>
                  <button
                    type="button"
                    onClick={() => void startLiveCamera()}
                    className="mt-3 inline-flex h-9.5 cursor-pointer items-center justify-center rounded-full bg-emerald-700 px-5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-800 active:scale-[0.98] sm:mt-3.5 sm:h-10 sm:px-6 sm:text-sm [@media(min-height:860px)]:mt-4 [@media(min-height:860px)]:h-11 [@media(min-height:860px)]:px-7"
                  >
                    Aktifkan Kamera
                  </button>
                </div>
              </div>
            )}

            {isAnalyzing && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-zinc-950/45 backdrop-blur-[2px]">
                <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-zinc-900/90 px-5 py-2.5 text-xs font-medium text-white shadow-md sm:text-sm">
                  <span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" />
                  <span>Agen AI sedang mengaudit objek...</span>
                </div>
              </div>
            )}
            </div>
          </div>

          {cameraError && (
            <div className="flex items-center gap-2 rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-xs font-medium text-zinc-700 shadow-xs sm:text-sm">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <span>{cameraError}</span>
            </div>
          )}

          {!isAnalyzing && scanDecision?.mode !== "divert_only" && (
            <SelectiveUpcyclePanel
              uiState={
                scanDecision?.mode === "craftable" ? selectiveState : "IDLE"
              }
              isCameraActive={cameraActive}
              detectedObject={
                scanDecision?.mode === "craftable"
                  ? scanDecision.materialLabel
                  : "Sampah Terpilah"
              }
              estimatedWeightGram={
                scanDecision?.mode === "craftable"
                  ? scanDecision.estimatedWeightGram
                  : 0
              }
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              availableTools={availableTools}
              onToggleTool={handleToggleTool}
              customNotes={customNotes}
              onChangeNotes={setCustomNotes}
              onSubmitRecommend={(skip) => void handleFetchSelectiveIdeas(skip)}
              onEditFilter={() => setSelectiveState("SELECTING_TOOLS")}
              response={selectiveResponse}
              onSelectRecommendation={handleSelectRecommendation}
            />
          )}

          {!isAnalyzing && scanDecision?.mode === "divert_only" && (
            <section
              aria-labelledby="smart-diversion-heading"
              className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-xs sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="smart-diversion-heading"
                  className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-zinc-900 sm:text-lg"
                >
                  <AlertTriangle
                    className={cn(
                      "h-4.5 w-4.5 shrink-0",
                      scanDecision.severity === "amber"
                        ? "text-amber-600"
                        : "text-red-600"
                    )}
                    aria-hidden="true"
                  />
                  <span>
                    Status Daur Ulang Mandiri •{" "}
                    {scanDecision.wasteKind === "organik"
                      ? "Organik"
                      : "Residu"}
                  </span>
                </h2>
                <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700">
                  {scanDecision.primaryItemName}
                </span>
              </div>

              <div className="mt-3.5 flex items-center gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50 px-3.5 py-2.5 text-xs font-semibold text-zinc-900 sm:text-sm">
                <span
                  className={cn(
                    "h-1.5 w-1.5 shrink-0 rounded-full",
                    scanDecision.severity === "amber"
                      ? "bg-amber-500"
                      : "bg-red-500"
                  )}
                />
                <span>Tidak Disarankan untuk Upcycling 3D</span>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-zinc-600 sm:text-[13px]">
                {scanDecision.reason}
              </p>

              <div className="mt-4">
                <p className="text-xs font-semibold text-zinc-900">
                  Langkah Penanganan Aman:
                </p>
                <ul className="mt-2.5 space-y-2 text-xs text-zinc-700 sm:text-[13px]">
                  {(scanDecision.wasteKind === "organik"
                    ? [
                        "Pisahkan dari plastik pembungkus, karet, dan stiker",
                        "Tiriskan air berlebih sebelum masuk komposter",
                        "Setor ke TPS3R / Mitra Kompos terdekat se-DIY",
                      ]
                    : [
                        "Kosongkan sisa isi & lipat rapi",
                        "Kumpulkan di wadah/kantong residu terpisah",
                        "Setor ke TPS3R / Depo pengolah residu terdekat se-DIY",
                      ]
                  ).map((stepLine) => (
                    <li key={stepLine} className="flex items-center gap-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50 text-zinc-700">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span className="font-medium">{stepLine}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowResiduEducation((v) => !v)}
                  className="inline-flex h-9.5 cursor-pointer items-center justify-center rounded-full border border-zinc-200 bg-white px-4 text-xs font-semibold text-zinc-700 shadow-2xs transition-colors hover:bg-zinc-50 active:scale-[0.98]"
                >
                  {showResiduEducation
                    ? "Tutup Edukasi Jenis Residu"
                    : "Lihat Edukasi Jenis Residu"}
                </button>
              </div>

              {showResiduEducation && (
                <div className="mt-3 rounded-xl border border-zinc-200/80 bg-zinc-50 p-3.5 text-xs leading-relaxed text-zinc-600">
                  <p className="font-semibold text-zinc-900">
                    Mengapa Residu &amp; Multilayer Dipisah?
                  </p>
                  <p className="mt-1">
                    Kemasan multilayer (foil + plastik), kertas berminyak, dan
                    tisu kotor menurunkan nilai jual pilahan bersih di Bank
                    Sampah. Mengisolasinya membantu TPS3R mengolah secara
                    terkontrol menjauhi TPA Piyungan.
                  </p>
                </div>
              )}
            </section>
          )}

          <section
            aria-labelledby="agent-reasoning-heading"
            className="rounded-2xl border border-emerald-900/12 bg-white px-4 py-3 shadow-sm sm:px-5 sm:py-4 [@media(min-height:860px)]:px-6 [@media(min-height:860px)]:py-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="agent-reasoning-heading"
                className="inline-flex items-center gap-2 text-sm font-bold text-zinc-900 sm:text-[15px] [@media(min-height:860px)]:text-base"
              >
                <Activity className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                <span>Live AI Reasoning Log</span>
              </h2>

              {scanResult && (
                <button
                  type="button"
                  onClick={() => setShowStepDetails((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-zinc-700 hover:text-zinc-900"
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

            <div className="relative mt-3 px-0 sm:px-1">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-4 left-4 h-0.5 -translate-y-1/2 rounded-full bg-zinc-200 sm:right-8 sm:left-8"
              />
              <div
                aria-hidden="true"
                style={{
                  width: `${Math.min(100, Math.round((pipelineStepIndex / 3) * 100))}%`,
                }}
                className="pointer-events-none absolute top-1/2 left-4 h-0.5 max-w-[calc(100%-2rem)] -translate-y-1/2 rounded-full bg-emerald-600 transition-all duration-300 sm:left-8 sm:max-w-[calc(100%-4rem)]"
              />
              <div className="relative z-10 flex items-center justify-between gap-1 sm:gap-1.5">
                {REASONING_PIPELINE_STEPS.map((label, idx) => {
                  const isCurrent = pipelineStepIndex === idx;
                  const isPassed = Boolean(scanResult) && idx < pipelineStepIndex;
                  return (
                    <div
                      key={label}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full bg-white px-1.5 py-1 text-[10px] font-semibold whitespace-nowrap transition-colors sm:gap-1.5 sm:px-2.5 sm:text-xs",
                        isCurrent
                          ? "text-emerald-800"
                          : isPassed
                            ? "text-zinc-900"
                            : "text-zinc-400"
                      )}
                    >
                      <span
                        className={cn(
                          "h-2 w-2 shrink-0 rounded-full border",
                          isCurrent
                            ? "border-emerald-700 bg-emerald-600 ring-2 ring-emerald-200"
                            : isPassed
                              ? "border-emerald-600 bg-emerald-600"
                              : "border-zinc-300 bg-white"
                        )}
                      />
                      <span>{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {scanResult && (
              <div className="mt-3.5 space-y-2.5">
                <p className="rounded-xl border border-emerald-900/10 bg-emerald-50/40 px-4 py-2.5 text-xs leading-relaxed text-zinc-700 sm:text-[13px]">
                  {scanResult.summary}
                </p>

                {showStepDetails && (
                  <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
                    {scanResult.agent_steps
                      .slice(0, visibleStepsCount)
                      .map((step) => (
                        <div
                          key={step.step}
                          className="rounded-xl border border-zinc-200/80 bg-zinc-50 px-3.5 py-2.5 text-xs"
                        >
                          <p className="font-mono font-semibold text-zinc-900">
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

        <div className="flex min-w-0 flex-col gap-3 [@media(min-height:860px)]:gap-4 lg:col-span-4">
          <section className="flex flex-col rounded-2xl border border-emerald-900/12 bg-white p-3.5 shadow-sm sm:p-4 [@media(min-height:860px)]:p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 text-[15px] font-bold text-zinc-900 sm:text-base [@media(min-height:860px)]:text-lg">
                  <ScanLine
                    className="h-4 w-4 shrink-0 text-emerald-700"
                    aria-hidden="true"
                  />
                  <span>Auto-Scan AI Live</span>
                </p>
                <div className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-zinc-500">
                  <span
                    className={cn(
                      "h-1.5 w-1.5 shrink-0 rounded-full",
                      scanResult
                        ? "bg-emerald-600"
                        : cameraActive && autoScanEnabled
                          ? "animate-pulse bg-emerald-600"
                          : autoScanEnabled
                            ? "bg-emerald-600"
                            : "bg-zinc-400"
                    )}
                  />
                  <span className="truncate">{autoScanSubtitle}</span>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={autoScanEnabled}
                aria-label="Aktifkan Auto-Scan Live"
                onClick={() => setAutoScanEnabled((v) => !v)}
                className={cn(
                  "relative inline-flex h-6.5 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors active:scale-[0.96]",
                  autoScanEnabled
                    ? "border-emerald-700 bg-emerald-700"
                    : "border-zinc-300 bg-zinc-200"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-4.5 w-4.5 rounded-full bg-white shadow-xs transition-transform",
                    autoScanEnabled ? "translate-x-5.5" : "translate-x-1"
                  )}
                />
              </button>
            </div>

            {!scanResult && (
              <div className="mt-2.5 [@media(min-height:860px)]:mt-4 rounded-xl border border-zinc-200/80 bg-zinc-50 p-3 [@media(min-height:860px)]:p-4">
                <p className="text-xs [@media(min-height:860px)]:text-[13px] leading-snug text-zinc-600">
                  Mengarahkan objek ke kamera akan mendeteksi sampah secara
                  otomatis tanpa klik jepret.
                </p>

                <div className="mt-2 [@media(min-height:860px)]:mt-3 flex items-center justify-between gap-3 rounded-lg border border-zinc-200/80 bg-white px-3 py-2 [@media(min-height:860px)]:px-3.5 [@media(min-height:860px)]:py-2.5">
                  <span className="text-xs [@media(min-height:860px)]:text-[13px] text-zinc-500">
                    Status:{" "}
                    <strong className="font-semibold text-zinc-900">
                      {autoScanStatusLabel}
                    </strong>
                  </span>

                  <div className="relative flex h-8 w-8 [@media(min-height:860px)]:h-9 [@media(min-height:860px)]:w-9 shrink-0 items-center justify-center">
                    <span
                      className={cn(
                        "absolute inset-0 rounded-full border border-zinc-300/80",
                        cameraActive && autoScanEnabled
                          ? "animate-ping bg-emerald-500/15"
                          : "bg-zinc-50"
                      )}
                    />
                    <svg
                      viewBox="0 0 36 36"
                      className="relative h-6 w-6 [@media(min-height:860px)]:h-6.5 [@media(min-height:860px)]:w-6.5"
                      aria-hidden="true"
                    >
                      <circle
                        cx="18"
                        cy="18"
                        r="14"
                        fill="none"
                        stroke="#E4E4E7"
                        strokeWidth="1.5"
                      />
                      <circle
                        cx="18"
                        cy="18"
                        r="8"
                        fill="none"
                        stroke="#15803D"
                        strokeWidth="1.5"
                      />
                      <path
                        d="M 18 18 L 28 11"
                        stroke="#18181B"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                      <circle cx="18" cy="18" r="2.2" fill="#18181B" />
                    </svg>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-3 [@media(min-height:860px)]:mt-4 space-y-1 border-t border-zinc-200/80 pt-2.5 [@media(min-height:860px)]:pt-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs [@media(min-height:860px)]:text-[13px] font-semibold text-zinc-900">
                  <Volume2
                    className="h-4 w-4 shrink-0 text-zinc-600"
                    aria-hidden="true"
                  />
                  <span>Panduan Suara Otomatis</span>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={voiceGuidanceEnabled}
                  aria-label="Aktifkan Panduan Suara Otomatis"
                  onClick={() => setVoiceGuidanceEnabled((v) => !v)}
                  className={cn(
                    "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors active:scale-[0.96]",
                    voiceGuidanceEnabled
                      ? "border-emerald-700 bg-emerald-700"
                      : "border-zinc-300 bg-zinc-200"
                  )}
                >
                  <span
                    className={cn(
                      "inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform",
                      voiceGuidanceEnabled ? "translate-x-6" : "translate-x-1"
                    )}
                  />
                </button>
              </div>
              <p className="text-[11px] text-zinc-500">
                Auto-Lock aktif • Hasil dikunci otomatis saat objek terdeteksi
              </p>
            </div>

            {scanResult && (
              <div className="mt-3.5 flex flex-1 flex-col justify-between space-y-3 border-t border-zinc-200/80 pt-3.5">
                <div className="space-y-2.5">
                  {scanResult.items.map((item) => {
                    const r3Categories =
                      item.r3_categories && item.r3_categories.length > 0
                        ? item.r3_categories
                        : item.category === "residu"
                          ? (["REDUCE"] as R3Category[])
                          : item.category === "organik"
                            ? (["RECYCLE"] as R3Category[])
                            : (["REUSE", "RECYCLE"] as R3Category[]);
                    const isCardboard = item.name.toLowerCase().includes("kardus");

                    return (
                      <div
                        key={item.id}
                        className="flex flex-col gap-2 rounded-xl border border-emerald-900/10 bg-white p-3 shadow-2xs"
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            className={cn(
                              "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                              item.category === "residu"
                                ? "border-rose-200/80 bg-rose-50 text-rose-600"
                                : isCardboard
                                  ? "border-amber-200/80 bg-amber-50 text-amber-700"
                                  : item.category === "organik"
                                    ? "border-emerald-200/80 bg-emerald-50 text-emerald-700"
                                    : "border-sky-200/80 bg-sky-50 text-sky-700"
                            )}
                          >
                            {item.category === "organik" ? (
                              <Leaf className="h-4 w-4" aria-hidden="true" />
                            ) : item.category === "residu" ? (
                              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                            ) : isCardboard ? (
                              <Package className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Recycle className="h-4 w-4" aria-hidden="true" />
                            )}
                          </span>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-zinc-900">
                              {item.name}
                            </p>

                            <div
                              className="mt-1.5 flex flex-wrap items-center gap-1"
                              aria-label="Klasifikasi 3R"
                            >
                              {r3Categories.map((cat) => {
                                const cfg = R3_BADGE_CONFIG[cat];
                                return (
                                  <span
                                    key={cat}
                                    className={cn(
                                      "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                                      cfg.pillClass
                                    )}
                                  >
                                    <span
                                      className={cn(
                                        "h-1.5 w-1.5 shrink-0 rounded-full",
                                        cfg.dotClass
                                      )}
                                    />
                                    <span>{cfg.label}</span>
                                  </span>
                                );
                              })}
                            </div>

                            <p className="tabular-metrics mt-1.5 text-[11px] font-medium text-zinc-500">
                              Est. {item.estimated_weight_gram}g •{" "}
                              <span
                                className={cn(
                                  "font-semibold",
                                  item.points_earned > 0
                                    ? "text-emerald-700"
                                    : "text-zinc-500"
                                )}
                              >
                                {item.points_earned > 0
                                  ? `+${item.points_earned} Poin`
                                  : "0 Poin"}
                              </span>
                            </p>

                            {item.r3_advice && (
                              <p className="mt-1 text-[11px] leading-snug text-zinc-600">
                                {item.r3_advice}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-2.5 pt-1">
                  <div className="flex items-start justify-between gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50 p-3">
                    <div className="flex items-start gap-2">
                      <Volume2
                        className="mt-0.5 h-4 w-4 shrink-0 text-zinc-600"
                        aria-hidden="true"
                      />
                      <p className="text-xs leading-snug text-zinc-600">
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
                      className="shrink-0 cursor-pointer rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50"
                    >
                      Ulangi
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={claimed || scanResult.total_points === 0}
                    onClick={handleClaimPoints}
                    className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-emerald-700 px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:border disabled:border-zinc-200 disabled:bg-zinc-100 disabled:text-zinc-400"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {claimed
                        ? "Sudah Diklaim ke Rapor Hijau"
                        : scanResult.total_points > 0
                          ? scanDecision?.mode === "divert_only"
                            ? `Klaim +${scanResult.total_points} Poin Pilah`
                            : `Klaim +${scanResult.total_points} Poin Hijau`
                          : "Residu Terkontaminasi (0 Poin)"}
                    </span>
                  </button>

                  {claimBanner && (
                    <div
                      role="status"
                      className="rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700"
                    >
                      {claimBanner}
                    </div>
                  )}

                  {activeDropPoint && (
                    <div className="space-y-2 pt-0.5">
                      <Link
                        href={`/peta?target=${activeDropPoint.locationId}`}
                        className="inline-flex h-10 w-full items-center justify-between rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-50"
                      >
                        <span className="inline-flex items-center gap-2 truncate">
                          <MapPin
                            className="h-4 w-4 shrink-0 text-zinc-600"
                            aria-hidden="true"
                          />
                          <span className="truncate">
                            Lihat Rute Setor di Peta
                          </span>
                        </span>
                        <span className="tabular-metrics shrink-0 font-mono text-[11px] font-semibold text-zinc-700">
                          {activeDropPoint.distanceKm} km
                        </span>
                      </Link>

                      {scanDecision?.mode === "craftable" ? (
                        <Link
                          href="/studio"
                          className="inline-flex h-10 w-full items-center justify-between rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-50"
                        >
                          <span className="inline-flex items-center gap-2 truncate">
                            <Box
                              className="h-4 w-4 shrink-0 text-zinc-600"
                              aria-hidden="true"
                            />
                            <span className="truncate">Buka Studio Daur 3D</span>
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-zinc-500">
                            {upcycleSuggestion?.wasteType ??
                              scanDecision.materialLabel}
                          </span>
                        </Link>
                      ) : scanDecision?.mode === "divert_only" &&
                        scanDecision.isReduceOnly ? (
                        <button
                          type="button"
                          disabled
                          title="Material residu (Reduce) tidak aman dirakit mandiri"
                          className="flex w-full cursor-not-allowed flex-col gap-1 rounded-xl border border-zinc-200/80 bg-zinc-50 px-3.5 py-2.5 text-left"
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-700">
                              <Lock
                                className="h-3.5 w-3.5 shrink-0 text-zinc-500"
                                aria-hidden="true"
                              />
                              <span>Studio Daur 3D Dikunci</span>
                            </span>
                            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-2 py-0.5 text-[10px] font-medium text-zinc-700">
                              <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                              <span>REDUCE</span>
                            </span>
                          </div>
                          <p className="text-[11px] leading-snug text-zinc-500">
                            Material residu tidak aman dirakit mandiri; arahkan ke
                            TPS3R se-DIY.
                          </p>
                        </button>
                      ) : (
                        <Link
                          href={`/peta?jenis=${scanDecision?.mode === "divert_only" ? scanDecision.wasteKind : "residu"}&autoLocate=true`}
                          className="inline-flex h-10 w-full items-center justify-between rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-50"
                        >
                          <span className="inline-flex items-center gap-2 truncate">
                            <MapPin
                              className="h-4 w-4 shrink-0 text-zinc-600"
                              aria-hidden="true"
                            />
                            <span className="truncate">Buka Peta DIY</span>
                          </span>
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleScanNextItem}
              className="mt-3 [@media(min-height:860px)]:mt-4 inline-flex h-9.5 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0F5132] px-4 text-xs [@media(min-height:860px)]:text-[13px] font-semibold text-white shadow-xs transition-colors hover:bg-[#146C43] active:scale-[0.98] sm:h-10 [@media(min-height:860px)]:h-11"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pindai Barang Berikutnya</span>
            </button>
          </section>

          <ScanSmartBottomCard
            mode={
              !scanResult || isAnalyzing
                ? "IDLE"
                : scanDecision?.mode === "craftable"
                  ? "RECYCLABLE"
                  : "NON_RECYCLABLE"
            }
            materialLabel={
              scanDecision?.mode === "craftable"
                ? scanDecision.materialLabel
                : scanDecision?.mode === "divert_only"
                  ? scanDecision.primaryItemName
                  : "Sampah Terpilah"
            }
            wasteKind={
              scanDecision?.mode === "divert_only"
                ? scanDecision.wasteKind
                : "residu"
            }
            estimatedWeightGram={
              scanDecision?.mode === "craftable"
                ? scanDecision.estimatedWeightGram
                : scanDecision?.mode === "divert_only"
                  ? scanDecision.estimatedWeightGram
                  : 0
            }
            sessionStats={sessionStats}
            locations={locations}
            onSelectQuickSample={handleSelectPreset}
          />
        </div>
      </div>
    </div>
  );
}

function ArBoundingBox({ item }: { item: ScanDetectedItem }) {
  const [ymin, xmin, ymax, xmax] = item.bbox;
  const top = `${ymin}%`;
  const left = `${xmin}%`;
  const height = `${Math.max(10, ymax - ymin)}%`;
  const width = `${Math.max(12, xmax - xmin)}%`;

  const r3Categories =
    item.r3_categories && item.r3_categories.length > 0
      ? item.r3_categories
      : item.category === "residu"
        ? (["REDUCE"] as R3Category[])
        : item.category === "organik"
          ? (["RECYCLE"] as R3Category[])
          : (["REUSE", "RECYCLE"] as R3Category[]);

  const isReduceOnly =
    r3Categories.length === 1 && r3Categories[0] === "REDUCE";
  const hasReuse = r3Categories.includes("REUSE");

  const headerPillClass = isReduceOnly
    ? "bg-rose-500/92 text-white border-rose-300/60"
    : hasReuse
      ? "bg-emerald-600/92 text-white border-emerald-300/60"
      : "bg-sky-600/92 text-white border-sky-300/60";

  const boxBorder = isReduceOnly
    ? "border-rose-400/90 bg-rose-500/5"
    : hasReuse
      ? "border-emerald-400/90 bg-emerald-500/5"
      : "border-sky-400/90 bg-sky-500/5";

  const r3TagText = `[${r3Categories.join(" / ")}]`;

  return (
    <div
      style={{ top, left, height, width }}
      className={cn(
        "pointer-events-none absolute z-10 rounded-xl border-2 transition-all duration-300",
        boxBorder
      )}
    >
      <div
        className={cn(
          "absolute top-1.5 left-1.5 max-w-[190px] rounded-lg border px-2 py-1 shadow-sm backdrop-blur-xs sm:-top-9 sm:left-0 sm:max-w-[235px]",
          headerPillClass
        )}
      >
        <p className="font-mono text-[9px] font-bold tracking-wider uppercase leading-none">
          {r3TagText}
        </p>
        <p className="mt-0.5 truncate text-[10px] font-semibold leading-tight">
          {item.name} • Est. {item.estimated_weight_gram}g
        </p>
      </div>
    </div>
  );
}
