"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type PanInfo,
} from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Trophy,
} from "lucide-react";
import { cn } from "@/lib/utils";

type BinId = "organik" | "anorganik" | "residu";

interface TrashItemDef {
  id: string;
  name: string;
  tag: string;
  targetBin: BinId;
  points: number;
  correctionHint: string;
}

interface BinDef {
  id: BinId;
  title: string;
  subtitle: string;
  accentHex: string;
  lidHex: string;
  bodyHex: string;
  cardClass: string;
  activeRingClass: string;
  badgeClass: string;
}

const TRASH_ITEMS: TrashItemDef[] = [
  {
    id: "pet-bottle",
    name: "Botol Plastik PET",
    tag: "Recyclable • +10 Poin",
    targetBin: "anorganik",
    points: 10,
    correctionHint:
      "Botol PET bersih termasuk Anorganik (3R) — cocok untuk upcycle atau Bank Sampah.",
  },
  {
    id: "cardboard",
    name: "Kardus Bekas",
    tag: "Recyclable • +10 Poin",
    targetBin: "anorganik",
    points: 10,
    correctionHint:
      "Kardus kering bernilai jual tinggi di Tong Kuning (Anorganik 3R).",
  },
  {
    id: "banana-peel",
    name: "Kulit Pisang",
    tag: "Organik • +10 Poin",
    targetBin: "organik",
    points: 10,
    correctionHint:
      "Kulit pisang mudah terurai menjadi kompos — masukkan ke Tong Hijau (Organik).",
  },
  {
    id: "sachet",
    name: "Kemasan Sachet Residu",
    tag: "REDUCE - Kurangi • +10 Poin",
    targetBin: "residu",
    points: 10,
    correctionHint:
      "Kemasan multilayer/sachet termasuk Residu sekali pakai — pisahkan ke Tong Merah.",
  },
  {
    id: "tin-can",
    name: "Kaleng Aluminium",
    tag: "Recyclable • +10 Poin",
    targetBin: "anorganik",
    points: 10,
    correctionHint:
      "Kaleng aluminium bisa didaur ulang berulang kali di Tong Kuning (Anorganik 3R).",
  },
];

const BINS: BinDef[] = [
  {
    id: "organik",
    title: "ORGANIK",
    subtitle: "Kompos & Sisa Makanan",
    accentHex: "#15803D",
    lidHex: "#16A34A",
    bodyHex: "#22C55E",
    cardClass: "border-emerald-200/90 bg-emerald-50/55",
    activeRingClass: "border-emerald-500 bg-emerald-50 ring-4 ring-emerald-200/70",
    badgeClass: "bg-emerald-700 text-white",
  },
  {
    id: "anorganik",
    title: "ANORGANIK (3R)",
    subtitle: "Reuse & Recycle",
    accentHex: "#CA8A04",
    lidHex: "#EAB308",
    bodyHex: "#FACC15",
    cardClass: "border-amber-200/90 bg-amber-50/55",
    activeRingClass: "border-amber-500 bg-amber-50 ring-4 ring-amber-200/75",
    badgeClass: "bg-amber-600 text-white",
  },
  {
    id: "residu",
    title: "RESIDU (REDUCE)",
    subtitle: "Sampah Sekali Pakai",
    accentHex: "#DC2626",
    lidHex: "#EF4444",
    bodyHex: "#F87171",
    cardClass: "border-rose-200/90 bg-rose-50/55",
    activeRingClass: "border-rose-500 bg-rose-50 ring-4 ring-rose-200/75",
    badgeClass: "bg-rose-600 text-white",
  },
];

function TrashItemArtwork({ id }: { id: string }) {
  if (id === "pet-bottle") {
    return (
      <svg viewBox="0 0 64 64" className="h-14 w-14 drop-shadow-sm" aria-hidden="true">
        <defs>
          <linearGradient id="petGradGame" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="100%" stopColor="#7DD3FC" />
          </linearGradient>
        </defs>
        <rect x="25" y="6" width="14" height="7" rx="2.5" fill="#15803D" stroke="#0F4C29" strokeWidth="2" />
        <path
          d="M27 13 L37 13 L42 22 C43 24 43 27 42 29 L41 32 L42 36 L42 53 C42 56.5 38.5 58 32 58 C25.5 58 22 56.5 22 53 L22 36 L23 32 L22 29 C21 27 21 24 22 22 Z"
          fill="url(#petGradGame)"
          stroke="#0284C7"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <rect x="22.5" y="31" width="19" height="10" rx="1.5" fill="#0EA5E9" fillOpacity="0.65" stroke="#0369A1" strokeWidth="1.5" />
        <path d="M27 20 L27 28 M27 44 L27 52" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
      </svg>
    );
  }

  if (id === "cardboard") {
    return (
      <svg viewBox="0 0 64 64" className="h-14 w-14 drop-shadow-sm" aria-hidden="true">
        <path d="M14 25 L32 16 L50 25 L50 47 L32 56 L14 47 Z" fill="#D4A373" stroke="#5E3E24" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M14 25 L32 34 L50 25 M32 34 L32 56" fill="none" stroke="#5E3E24" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M15 25 L32 16 L49 25 L32 33 Z" fill="#8C6239" />
        <path d="M14 25 L6 18 L23 10 L32 16 Z" fill="#E6BE94" stroke="#5E3E24" strokeWidth="2" strokeLinejoin="round" />
        <path d="M50 25 L58 18 L41 10 L32 16 Z" fill="#C99463" stroke="#5E3E24" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }

  if (id === "banana-peel") {
    return (
      <svg viewBox="0 0 64 64" className="h-14 w-14 drop-shadow-sm" aria-hidden="true">
        <path
          d="M31 11 L35 11 L35 20 C44 26 52 38 51 47 C43 45 38 38 33 31 C29 41 21 49 12 49 C12 39 20 28 29 20 Z"
          fill="#FDE047"
          stroke="#A16207"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M33 27 C34 35 37 45 40 53 C33 54 27 51 25 46 C27 38 29 32 33 27 Z"
          fill="#FEF08A"
          stroke="#A16207"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <rect x="30" y="9" width="6" height="4" rx="1.5" fill="#78350F" />
        <circle cx="43" cy="39" r="1.8" fill="#854D0E" opacity="0.55" />
        <circle cx="20" cy="41" r="1.6" fill="#854D0E" opacity="0.55" />
      </svg>
    );
  }

  if (id === "sachet") {
    return (
      <svg viewBox="0 0 64 64" className="h-14 w-14 drop-shadow-sm" aria-hidden="true">
        <path
          d="M15 12 L49 12 L45 19 L45 45 L49 52 L15 52 L19 45 L19 19 Z"
          fill="#FB923C"
          stroke="#9A3412"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <rect x="23" y="23" width="18" height="17" rx="3.5" fill="#FFEDD5" stroke="#9A3412" strokeWidth="1.8" />
        <path d="M27 29 L37 29 M27 34 L34 34" stroke="#EA580C" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M18 15 L46 15 M18 49 L46 49" stroke="#C2410C" strokeWidth="1.4" strokeDasharray="3 3" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className="h-14 w-14 drop-shadow-sm" aria-hidden="true">
      <defs>
        <linearGradient id="canGradGame" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#CBD5E1" />
          <stop offset="45%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
      </defs>
      <rect x="19" y="13" width="26" height="40" rx="5" fill="url(#canGradGame)" stroke="#475569" strokeWidth="2.2" />
      <ellipse cx="32" cy="14" rx="12" ry="3.5" fill="#E2E8F0" stroke="#475569" strokeWidth="2" />
      <rect x="20" y="24" width="24" height="16" fill="#0EA5E9" fillOpacity="0.82" />
      <path d="M25 32 L39 32" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M24 18 L24 48" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
    </svg>
  );
}

function BinIllustration({
  bin,
  isHovered,
}: {
  bin: BinDef;
  isHovered: boolean;
}) {
  return (
    <div className="relative mx-auto flex h-24 w-24 items-center justify-center sm:h-28 sm:w-28">
      <svg viewBox="0 0 110 112" className="h-full w-full overflow-visible drop-shadow-sm" aria-hidden="true">
        {/* Animated Hinged Bin Lid */}
        <motion.g
          animate={
            isHovered
              ? { y: -8, rotate: -20 }
              : { y: 0, rotate: 0 }
          }
          transition={{ type: "spring", stiffness: 420, damping: 20 }}
          style={{ transformOrigin: "20px 28px" }}
        >
          <rect
            x="43"
            y="14"
            width="24"
            height="7"
            rx="3.5"
            fill={bin.accentHex}
          />
          <rect
            x="16"
            y="20"
            width="78"
            height="12"
            rx="5"
            fill={bin.lidHex}
            stroke={bin.accentHex}
            strokeWidth="2.4"
          />
        </motion.g>

        {/* Main Bin Body */}
        <path
          d="M23 34 L87 34 L80 99 C79.5 103 76 105 72 105 L38 105 C34 105 30.5 103 30 99 Z"
          fill={bin.bodyHex}
          stroke={bin.accentHex}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Vertical Grip Ridges */}
        <path
          d="M39 46 L41 93 M55 46 L55 93 M71 46 L69 93"
          stroke={bin.accentHex}
          strokeOpacity="0.45"
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* Center Recycle/Stream Crest */}
        <circle cx="55" cy="69" r="14" fill="#FFFFFF" fillOpacity="0.88" />
        {bin.id === "organik" ? (
          <path
            d="M55 77 C55 68 60 62 65 60 C64 68 60 73 55 74 C51 73 48 69 47 64 C51 64 54 67 55 72 Z"
            fill={bin.accentHex}
          />
        ) : bin.id === "anorganik" ? (
          <path
            d="M55 59 L62 71 L48 71 Z"
            fill="none"
            stroke={bin.accentHex}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M49 63 L61 75 M61 63 L49 75"
            stroke={bin.accentHex}
            strokeWidth="3"
            strokeLinecap="round"
          />
        )}
      </svg>
    </div>
  );
}

export function TrashSortingGame() {
  const shouldReduceMotion = Boolean(useReducedMotion());

  const [rackItems, setRackItems] = useState<TrashItemDef[]>(TRASH_ITEMS);
  const [score, setScore] = useState<number>(0);
  const [sortedCount, setSortedCount] = useState<number>(0);
  const [totalAttemptTarget, setTotalAttemptTarget] = useState<number>(
    TRASH_ITEMS.length
  );
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [draggingItemId, setDraggingItemId] = useState<string | null>(null);
  const [hoveredBinId, setHoveredBinId] = useState<BinId | null>(null);
  const [shakingBinId, setShakingBinId] = useState<BinId | null>(null);
  const [popBinState, setPopBinState] = useState<{
    binId: BinId;
    seq: number;
  } | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const binRefs = useRef<Record<BinId, HTMLDivElement | null>>({
    organik: null,
    anorganik: null,
    residu: null,
  });

  useEffect(() => {
    if (!shakingBinId) return;
    const t = setTimeout(() => setShakingBinId(null), 550);
    return () => clearTimeout(t);
  }, [shakingBinId]);

  useEffect(() => {
    if (!popBinState) return;
    const t = setTimeout(() => setPopBinState(null), 1100);
    return () => clearTimeout(t);
  }, [popBinState]);

  const detectBinAtPoint = useCallback(
    (pageX: number, pageY: number): BinId | null => {
      if (typeof window === "undefined") return null;
      const clientX = pageX - window.scrollX;
      const clientY = pageY - window.scrollY;
      const tolerance = 14;

      for (const bin of BINS) {
        const el = binRefs.current[bin.id];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (
          clientX >= rect.left - tolerance &&
          clientX <= rect.right + tolerance &&
          clientY >= rect.top - tolerance &&
          clientY <= rect.bottom + tolerance
        ) {
          return bin.id;
        }
      }
      return null;
    },
    []
  );

  const evaluateDrop = useCallback(
    (item: TrashItemDef, droppedBinId: BinId) => {
      const binObj = BINS.find((b) => b.id === droppedBinId)!;
      if (item.targetBin === droppedBinId) {
        setRackItems((prev) => prev.filter((it) => it.id !== item.id));
        setScore((s) => s + item.points);
        setSortedCount((c) => c + 1);
        setSelectedItemId(null);
        setPopBinState((prev) => ({
          binId: droppedBinId,
          seq: (prev?.seq ?? 0) + 1,
        }));
        setFeedback({
          type: "success",
          text: `Sempurna! ${item.name} masuk ke Tong ${binObj.title} (+${item.points} Poin!)`,
        });
      } else {
        setShakingBinId(droppedBinId);
        setFeedback({
          type: "error",
          text: `Kurang tepat untuk Tong ${binObj.title}. ${item.correctionHint}`,
        });
      }
    },
    []
  );

  const handleDrag = useCallback(
    (item: TrashItemDef, info: PanInfo) => {
      const hitBin = detectBinAtPoint(info.point.x, info.point.y);
      setHoveredBinId(hitBin === item.targetBin ? hitBin : null);
    },
    [detectBinAtPoint]
  );

  const handleDragEnd = useCallback(
    (item: TrashItemDef, info: PanInfo) => {
      const hitBin = detectBinAtPoint(info.point.x, info.point.y);
      setDraggingItemId(null);
      setHoveredBinId(null);
      if (hitBin) {
        evaluateDrop(item, hitBin);
      }
    },
    [detectBinAtPoint, evaluateDrop]
  );

  const handleNextRound = () => {
    setRackItems(TRASH_ITEMS);
    setTotalAttemptTarget((prev) => prev + TRASH_ITEMS.length);
    setSelectedItemId(null);
    setFeedback(null);
  };

  const handleReset = () => {
    setRackItems(TRASH_ITEMS);
    setScore(0);
    setSortedCount(0);
    setTotalAttemptTarget(TRASH_ITEMS.length);
    setSelectedItemId(null);
    setDraggingItemId(null);
    setHoveredBinId(null);
    setShakingBinId(null);
    setPopBinState(null);
    setFeedback(null);
  };

  const draggingItem =
    draggingItemId
      ? rackItems.find((it) => it.id === draggingItemId) ?? null
      : null;

  return (
    <section
      aria-labelledby="trash-sorting-game-heading"
      className="relative overflow-hidden rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-xs sm:p-7"
    >
      {/* Top Header & Score Pill */}
      <div className="flex flex-col justify-between gap-3 border-b border-zinc-100 pb-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-200/80 bg-emerald-50 text-emerald-700">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2
              id="trash-sorting-game-heading"
              className="text-lg font-extrabold tracking-tight text-zinc-900 sm:text-xl"
            >
              Simulasi Pilah Sampah 3R
            </h2>
          </div>
          <p className="mt-1 text-xs font-medium text-zinc-600 sm:text-[13px]">
            Tarik dan masukkan sampah ke tong yang tepat untuk melatih kebiasaan
            pilah dari rumah!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="tabular-metrics inline-flex items-center gap-2 rounded-full border border-emerald-200/90 bg-emerald-50/80 px-3.5 py-1.5 text-xs font-bold text-emerald-900">
            <Trophy className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            <span>
              Skor Latihan: {score} Poin • Berhasil Pilah: {sortedCount}/
              {totalAttemptTarget}
            </span>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3.5 text-xs font-semibold text-zinc-700 shadow-2xs transition-colors hover:border-emerald-300 hover:bg-emerald-50/50 active:scale-[0.98]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Live Educational Feedback Toast / Banner */}
      <AnimatePresence mode="wait">
        {feedback && (
          <motion.div
            key={feedback.text}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            role="status"
            className={cn(
              "mt-4 flex items-center gap-2.5 rounded-2xl border px-4 py-2.5 text-xs font-semibold sm:text-[13px]",
              feedback.type === "success"
                ? "border-emerald-200 bg-emerald-50/90 text-emerald-900"
                : "border-rose-200 bg-rose-50/90 text-rose-900"
            )}
          >
            {feedback.type === "success" ? (
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="h-4 w-4 shrink-0 text-rose-600"
                aria-hidden="true"
              />
            )}
            <span>{feedback.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Rack: Draggable Waste Items */}
      <div className="mt-4 rounded-2xl border border-emerald-900/10 bg-emerald-50/35 p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold tracking-wide text-zinc-700 uppercase">
            Rak Sampah Rumah ({rackItems.length} tersisa)
          </p>
          <p className="text-[11px] font-medium text-zinc-500">
            Seret ke tong di bawah atau ketuk item lalu ketuk tong target
          </p>
        </div>

        {rackItems.length > 0 ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5 sm:gap-3">
            <AnimatePresence>
              {rackItems.map((item) => {
                const isSelected = selectedItemId === item.id;
                const isDraggingThis = draggingItemId === item.id;
                return (
                  <motion.div
                    key={item.id}
                    layout
                    drag={!shouldReduceMotion}
                    dragSnapToOrigin
                    dragElastic={0.35}
                    dragTransition={{ bounceStiffness: 420, bounceDamping: 22 }}
                    whileHover={
                      shouldReduceMotion ? undefined : { scale: 1.05, y: -3 }
                    }
                    whileDrag={
                      shouldReduceMotion
                        ? undefined
                        : { scale: 1.15, rotate: 8 }
                    }
                    exit={{ scale: 0.15, opacity: 0, y: 36 }}
                    transition={{ type: "spring", stiffness: 380, damping: 24 }}
                    onDragStart={() => {
                      setDraggingItemId(item.id);
                      setSelectedItemId(item.id);
                    }}
                    onDrag={(_, info) => handleDrag(item, info)}
                    onDragEnd={(_, info) => handleDragEnd(item, info)}
                    onClick={() =>
                      setSelectedItemId((prev) =>
                        prev === item.id ? null : item.id
                      )
                    }
                    role="button"
                    tabIndex={0}
                    aria-label={`${item.name}, ${item.tag}`}
                    aria-pressed={isSelected}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedItemId((prev) =>
                          prev === item.id ? null : item.id
                        );
                      }
                    }}
                    className={cn(
                      "relative flex touch-none flex-col items-center rounded-2xl border bg-white p-3 text-center shadow-xs transition-colors select-none cursor-grab active:cursor-grabbing",
                      isDraggingThis ? "z-50 shadow-xl" : "z-10",
                      isSelected
                        ? "border-emerald-600 ring-2 ring-emerald-200"
                        : "border-emerald-900/10 hover:border-emerald-300"
                    )}
                  >
                    <TrashItemArtwork id={item.id} />
                    <p className="mt-1.5 text-xs font-bold leading-snug text-zinc-900">
                      {item.name}
                    </p>
                    <span className="mt-1 inline-flex rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[10px] font-semibold text-zinc-600">
                      {item.tag}
                    </span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-emerald-300 bg-white/90 py-6 text-center">
            <p className="text-sm font-bold text-emerald-900">
              Hebat! Semua 5 sampah di ronde ini berhasil dipilah dengan tepat!
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleNextRound}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-emerald-700 px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-800"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Main Ronde Berikutnya (+5 Item)</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-4 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ulangi dari 0</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Row: 3 Interactive Drop-Target Bins */}
      <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-3 sm:gap-4">
        {BINS.map((bin) => {
          const isTargetHover =
            hoveredBinId === bin.id && draggingItem?.targetBin === bin.id;
          const isShaking = shakingBinId === bin.id;
          const isPopping = popBinState?.binId === bin.id;
          const activeSelectedItem = selectedItemId
            ? rackItems.find((it) => it.id === selectedItemId) ?? null
            : null;

          return (
            <motion.div
              key={bin.id}
              ref={(el) => {
                binRefs.current[bin.id] = el;
              }}
              animate={
                isShaking && !shouldReduceMotion
                  ? { x: [0, -10, 10, -8, 8, -4, 4, 0] }
                  : isTargetHover && !shouldReduceMotion
                    ? { scale: 1.08 }
                    : { scale: 1, x: 0 }
              }
              transition={
                isShaking
                  ? { duration: 0.45 }
                  : { type: "spring", stiffness: 360, damping: 20 }
              }
              onClick={() => {
                if (activeSelectedItem) {
                  evaluateDrop(activeSelectedItem, bin.id);
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={`Tong ${bin.title}: ${bin.subtitle}`}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === " ") && activeSelectedItem) {
                  e.preventDefault();
                  evaluateDrop(activeSelectedItem, bin.id);
                }
              }}
              className={cn(
                "relative flex flex-col items-center rounded-2xl border p-4 text-center transition-colors",
                activeSelectedItem ? "cursor-pointer" : "cursor-default",
                isTargetHover ? bin.activeRingClass : bin.cardClass
              )}
            >
              {/* Floating +10 Poin! Pop Animation */}
              <AnimatePresence>
                {isPopping && (
                  <motion.div
                    key={popBinState.seq}
                    initial={{ opacity: 0, y: 12, scale: 0.7 }}
                    animate={{ opacity: 1, y: -16, scale: 1.08 }}
                    exit={{ opacity: 0, y: -34, scale: 0.9 }}
                    transition={{ type: "spring", stiffness: 420, damping: 18 }}
                    className="pointer-events-none absolute top-2 z-30 rounded-full bg-emerald-700 px-3 py-1 text-xs font-extrabold text-white shadow-md"
                  >
                    +10 Poin!
                  </motion.div>
                )}
              </AnimatePresence>

              <BinIllustration bin={bin} isHovered={isTargetHover} />

              <span
                className={cn(
                  "mt-2 inline-flex rounded-full px-3 py-0.5 text-[11px] font-extrabold tracking-wide",
                  bin.badgeClass
                )}
              >
                {bin.title}
              </span>
              <p className="mt-1 text-xs font-semibold text-zinc-600">
                {bin.subtitle}
              </p>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
