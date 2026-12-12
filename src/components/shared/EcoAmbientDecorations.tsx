"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, X } from "lucide-react";
import type { R3Category, ScanPresetId } from "@/lib/types";
import { cn } from "@/lib/utils";

interface EcoDecoItem {
  id: string;
  title: string;
  presetId: ScanPresetId;
  r3Label: string;
  r3Type: R3Category;
  tip: string;
  positionClass: string;
  popoverAlign: "left" | "right";
  initialRotate: number;
  floatDelay: number;
}

const ECO_PLAYABLE_ITEMS: EcoDecoItem[] = [
  {
    id: "deco-cardboard",
    title: "Kardus Bekas Kering",
    presetId: "clean_cardboard",
    r3Label: "RECYCLE • Daur Ulang",
    r3Type: "RECYCLE",
    tip: "Lipat pipih kardus kering & lepas lakban sebelum setor atau rakit di Studio 3D.",
    positionClass: "top-[86px] right-2 xl:right-3 2xl:right-14",
    popoverAlign: "right",
    initialRotate: -8,
    floatDelay: 0,
  },
  {
    id: "deco-pet-bottle",
    title: "Botol Plastik PET",
    presetId: "clean_pet",
    r3Label: "REUSE • RECYCLE",
    r3Type: "REUSE",
    tip: "Bilas 2x & lepas label agar siap jadi pot hidroponik atau meraih +20 Poin Hijau.",
    positionClass: "top-[188px] right-2 xl:right-2.5 2xl:right-8",
    popoverAlign: "right",
    initialRotate: 18,
    floatDelay: 0.7,
  },
  {
    id: "deco-sprout",
    title: "Tunas Daun Eco",
    presetId: "mixed_canteen",
    r3Label: "RECYCLE • Kompos",
    r3Type: "RECYCLE",
    tip: "Sampah organik bersih diolah menjadi kompos & pakan maggot di TPS3R DIY.",
    positionClass: "top-[310px] right-3 xl:right-4 2xl:right-12",
    popoverAlign: "right",
    initialRotate: -4,
    floatDelay: 1.3,
  },
  {
    id: "deco-sachet",
    title: "Kemasan Sachet Residu",
    presetId: "sachet_residu",
    r3Label: "REDUCE • Kurangi",
    r3Type: "REDUCE",
    tip: "Kemasan multilayer tidak aman untuk DIY 3D — kumpulkan ke drop box residu.",
    positionClass: "top-[265px] left-2 xl:left-2.5 2xl:left-8",
    popoverAlign: "left",
    initialRotate: -10,
    floatDelay: 1.0,
  },
  {
    id: "deco-recycle-badge",
    title: "Siklus Daur Ulang 3R",
    presetId: "clean_pet",
    r3Label: "REUSE • Guna Ulang",
    r3Type: "REUSE",
    tip: "Tarik & lempar aku! Atau klik Uji Sampel untuk langsung memindai botol PET di Scan AI.",
    positionClass: "bottom-[156px] left-2 xl:left-3 2xl:left-10",
    popoverAlign: "left",
    initialRotate: 6,
    floatDelay: 0.4,
  },
];

function DecoIllustration({ id }: { id: string }) {
  if (id === "deco-cardboard") {
    return (
      <svg
        viewBox="0 0 64 64"
        className="h-12 w-12 drop-shadow-xs 2xl:h-14 2xl:w-14"
        aria-hidden="true"
      >
        <path
          d="M15 26 L32 18 L49 26 L49 46 L32 54 L15 46 Z"
          fill="#D4A373"
          stroke="#5E3E24"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M15 26 L32 34 L49 26 M32 34 L32 54"
          fill="none"
          stroke="#5E3E24"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M16 26 L32 18 L48 26 L32 33 Z" fill="#8C6239" />
        <path
          d="M15 26 L7 19 L23 11 L32 18 Z"
          fill="#E6BE94"
          stroke="#5E3E24"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path
          d="M49 26 L57 19 L41 11 L32 18 Z"
          fill="#C99463"
          stroke="#5E3E24"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path
          d="M15 26 L10 32 L26 40 L32 34 Z"
          fill="#DFB284"
          stroke="#5E3E24"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path
          d="M49 26 L54 32 L38 40 L32 34 Z"
          fill="#DFB284"
          stroke="#5E3E24"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (id === "deco-pet-bottle") {
    return (
      <svg
        viewBox="0 0 64 64"
        className="h-12 w-12 drop-shadow-xs 2xl:h-14 2xl:w-14"
        aria-hidden="true"
      >
        <rect
          x="26"
          y="7"
          width="12"
          height="6"
          rx="1.8"
          fill="#3898C8"
          stroke="#1D6E96"
          strokeWidth="2"
        />
        <path
          d="M27 13 L37 13 L42 22 C43 24 43 26 42 28 L41 31 L42 35 L42 52 C42 56 39 58 32 58 C25 58 22 56 22 52 L22 35 L23 31 L22 28 C21 26 21 24 22 22 Z"
          fill="#DDF3FC"
          stroke="#1D6E96"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M22.5 31 L41.5 31 L41.5 41 L22.5 41 Z"
          fill="#7BC8EC"
          stroke="#1D6E96"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M27 21 C26 23 26 26 26 28 M27 44 L27 52"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />
      </svg>
    );
  }

  if (id === "deco-sprout") {
    return (
      <svg
        viewBox="0 0 64 64"
        className="h-11 w-11 drop-shadow-xs 2xl:h-13 2xl:w-13"
        aria-hidden="true"
      >
        <path
          d="M32 54 L32 34"
          stroke="#357A57"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M32 38 C22 38 14 30 14 19 C25 19 32 27 32 38 Z"
          fill="#7BE089"
          stroke="#357A57"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M32 35 C41 34 49 26 50 16 C39 16 32 25 32 35 Z"
          fill="#9AE9A3"
          stroke="#357A57"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M32 36 L21 25 M32 33 L43 22"
          stroke="#357A57"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (id === "deco-recycle-badge") {
    return (
      <svg
        viewBox="0 0 64 64"
        className="h-12 w-12 drop-shadow-xs 2xl:h-14 2xl:w-14"
        aria-hidden="true"
      >
        <path
          d="M26 14 L38 14 L44 24 L48 22 L43 32 L32 31 L36 29 L31 20 L22 20 Z"
          fill="#DCEFE5"
          stroke="#7EA693"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path
          d="M49 34 L43 46 L33 46 L33 50 L24 42 L33 34 L33 38 L40 38 L44 31 Z"
          fill="#CFEAD9"
          stroke="#7EA693"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path
          d="M20 46 L14 36 L20 26 L16 24 L26 22 L28 32 L24 30 L20 37 L25 44 Z"
          fill="#DCEFE5"
          stroke="#7EA693"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      className="h-12 w-12 drop-shadow-xs 2xl:h-13 2xl:w-13"
      aria-hidden="true"
    >
      <path
        d="M17 15 L47 15 L44 21 L44 45 L47 51 L17 51 L20 45 L20 21 Z"
        fill="#FDBA74"
        stroke="#9A3412"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <rect
        x="24"
        y="25"
        width="16"
        height="14"
        rx="3"
        fill="#FFEDD5"
        stroke="#9A3412"
        strokeWidth="1.6"
      />
      <path
        d="M27 32 L37 32"
        stroke="#9A3412"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function EcoAmbientDecorations() {
  const pathname = usePathname();
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const draggingIdRef = useRef<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const isHome = pathname === "/";
  const isScanPage = pathname.startsWith("/scan");
  const isDashboardPage = pathname.startsWith("/dashboard");
  const shouldHideDecorations = isHome || isScanPage || isDashboardPage;

  useEffect(() => {
    if (!activeItemId) return;

    const timer = setTimeout(() => {
      setActiveItemId(null);
    }, 6500);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveItemId(null);
      }
    };

    const handlePointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setActiveItemId(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [activeItemId]);

  if (shouldHideDecorations) return null;

  const triggerScanSample = (presetId: ScanPresetId) => {
    window.dispatchEvent(
      new CustomEvent("dauriva:quick-sample", {
        detail: { presetId },
      })
    );
    setActiveItemId(null);
  };

  return (
    <>
      {/* Layer 1: Background Hand-Drawn Eco Doodles (visible 768px+, non-blocking) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 hidden overflow-hidden md:block"
      >
        {/* Top-Right Hand-Drawn Composition (Curves, Faint Recycle Emblem, Sparkle Star, Circulation Arrows & Leaf Accent) */}
        <svg
          viewBox="0 0 320 340"
          className="absolute top-14 -right-2 h-72 w-72 opacity-95 lg:h-80 lg:w-80"
          fill="none"
        >
          {/* Sweeping dashed curve across top-right corner */}
          <path
            d="M15 24 C75 110, 185 115, 305 145"
            stroke="#5E9B80"
            strokeWidth="1.9"
            strokeDasharray="5 6"
            strokeLinecap="round"
          />
          {/* Swirl loop dashed path on far right */}
          <path
            d="M312 185 C270 195, 250 235, 276 250 C298 262, 305 232, 282 226 C262 222, 245 268, 290 315"
            stroke="#5E9B80"
            strokeWidth="1.8"
            strokeDasharray="5 5"
            strokeLinecap="round"
          />
          {/* Recycle watermark at top */}
          <g transform="translate(88 26) scale(0.78)" opacity="0.92">
            <path
              d="M26 14 L38 14 L44 24 L48 22 L43 32 L32 31 L36 29 L31 20 L22 20 Z"
              fill="#B8E4CE"
              stroke="#49856A"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <path
              d="M49 34 L43 46 L33 46 L33 50 L24 42 L33 34 L33 38 L40 38 L44 31 Z"
              fill="#B8E4CE"
              stroke="#49856A"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <path
              d="M20 46 L14 36 L20 26 L16 24 L26 22 L28 32 L24 30 L20 37 L25 44 Z"
              fill="#B8E4CE"
              stroke="#49856A"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
          </g>
          {/* Warm yellow sparkle star */}
          <path
            d="M274 70 L278 81 L289 85 L278 89 L274 100 L270 89 L259 85 L270 81 Z"
            fill="#FDE047"
            stroke="#548E73"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          {/* Two curved circulation arrows between box & bottle */}
          <path
            d="M235 88 C258 92, 266 106, 264 126"
            stroke="#478267"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M258 121 L264 128 L270 121"
            stroke="#478267"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M214 176 C192 164, 188 144, 198 126"
            stroke="#478267"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M191 129 L199 124 L201 133"
            stroke="#478267"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Small open circle & mint leaf accent */}
          <circle
            cx="106"
            cy="158"
            r="4.2"
            stroke="#49856A"
            strokeWidth="1.7"
          />
          <path
            d="M44 134 C56 126, 70 128, 76 142 C62 148, 50 146, 44 134 Z"
            fill="#AEE0C6"
            stroke="#49856A"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M46 135 L72 140"
            stroke="#49856A"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>

        {/* Bottom-Left Hand-Drawn Composition (S-Curve Dashed Trail, Sprigs, Leaf, Swirl Loop) */}
        <svg
          viewBox="0 0 260 360"
          className="absolute bottom-6 -left-2 h-80 w-60 opacity-95 lg:h-96 lg:w-64"
          fill="none"
        >
          {/* Flowing vertical S-curve */}
          <path
            d="M14 14 C120 45, 92 145, 118 205 C135 245, 192 252, 245 244"
            stroke="#5E9B80"
            strokeWidth="1.9"
            strokeDasharray="5 6"
            strokeLinecap="round"
          />
          {/* Bottom swirl loop */}
          <path
            d="M12 256 C52 262, 68 300, 44 318 C25 332, 18 298, 42 292 C66 286, 86 324, 132 332"
            stroke="#5E9B80"
            strokeWidth="1.8"
            strokeDasharray="5 5"
            strokeLinecap="round"
          />
          {/* Small circle dot */}
          <circle
            cx="128"
            cy="92"
            r="4.4"
            stroke="#49856A"
            strokeWidth="1.7"
          />
          {/* Upper botanical leaf sprig */}
          <g stroke="#49856A" strokeWidth="1.7" strokeLinejoin="round">
            <path d="M56 112 L34 68" strokeLinecap="round" />
            <path
              d="M34 68 C25 66, 22 57, 29 52 C36 57, 37 64, 34 68 Z"
              fill="#BCE7D0"
            />
            <path
              d="M41 82 C31 82, 26 75, 31 69 C39 71, 43 77, 41 82 Z"
              fill="#BCE7D0"
            />
            <path
              d="M41 80 C48 72, 56 72, 57 80 C52 86, 44 85, 41 80 Z"
              fill="#BCE7D0"
            />
            <path
              d="M48 96 C38 97, 34 90, 39 84 C47 86, 50 92, 48 96 Z"
              fill="#BCE7D0"
            />
            <path
              d="M49 95 C56 87, 64 87, 65 95 C59 101, 52 100, 49 95 Z"
              fill="#BCE7D0"
            />
          </g>
          {/* Hand-drawn veined leaf mid-left */}
          <g transform="translate(36 130)">
            <path
              d="M8 46 C4 26, 16 8, 34 4 C36 24, 24 40, 8 46 Z"
              fill="#AEE0C6"
              stroke="#49856A"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path
              d="M8 46 L31 8 M16 32 L13 22 M21 24 L29 22"
              stroke="#49856A"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </g>
          {/* Lower botanical leaf sprig */}
          <g stroke="#49856A" strokeWidth="1.7" strokeLinejoin="round">
            <path d="M126 328 L104 282" strokeLinecap="round" />
            <path
              d="M104 282 C96 279, 94 270, 101 266 C108 271, 108 278, 104 282 Z"
              fill="#AEE0C6"
            />
            <path
              d="M111 296 C101 296, 96 289, 101 283 C109 285, 113 291, 111 296 Z"
              fill="#AEE0C6"
            />
            <path
              d="M112 295 C119 287, 127 287, 128 295 C122 301, 115 300, 112 295 Z"
              fill="#AEE0C6"
            />
            <path
              d="M119 311 C109 312, 104 305, 110 299 C117 301, 121 307, 119 311 Z"
              fill="#AEE0C6"
            />
            <path
              d="M120 310 C127 302, 135 302, 136 310 C130 316, 123 315, 120 310 Z"
              fill="#AEE0C6"
            />
          </g>
        </svg>
      </div>

      {/* Layer 2: Interactive Playable Margin Items (visible 1280px+ above page background) */}
      <div
        ref={containerRef}
        className="pointer-events-none fixed inset-0 z-30 hidden overflow-hidden xl:block"
      >
        {ECO_PLAYABLE_ITEMS.map((item) => {
          const isOpen = activeItemId === item.id;
          const dotClass =
            item.r3Type === "REUSE"
              ? "bg-emerald-500"
              : item.r3Type === "RECYCLE"
                ? "bg-sky-500"
                : "bg-rose-500";

          return (
            <div
              key={item.id}
              className={cn("pointer-events-auto absolute", item.positionClass)}
            >
              <motion.button
                type="button"
                tabIndex={-1}
                aria-label={`Mainkan ${item.title}`}
                drag={!shouldReduceMotion}
                dragSnapToOrigin
                dragElastic={0.45}
                dragTransition={{ bounceStiffness: 260, bounceDamping: 16 }}
                initial={{ rotate: item.initialRotate }}
                animate={
                  shouldReduceMotion
                    ? { rotate: item.initialRotate }
                    : {
                        y: [0, -5, 0],
                        rotate: [
                          item.initialRotate,
                          item.initialRotate + 3,
                          item.initialRotate,
                        ],
                      }
                }
                transition={{
                  duration: 4.5,
                  delay: item.floatDelay,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                whileHover={{ scale: 1.15, rotate: item.initialRotate + 6 }}
                whileTap={{ scale: 0.9 }}
                onDragStart={() => {
                  draggingIdRef.current = item.id;
                }}
                onDragEnd={() => {
                  setTimeout(() => {
                    if (draggingIdRef.current === item.id) {
                      draggingIdRef.current = null;
                    }
                  }, 120);
                }}
                onClick={() => {
                  if (draggingIdRef.current === item.id) return;
                  setActiveItemId((prev) =>
                    prev === item.id ? null : item.id
                  );
                }}
                className="group relative flex cursor-grab items-center justify-center rounded-2xl p-1 transition-shadow hover:bg-white/75 hover:shadow-sm active:cursor-grabbing"
              >
                <DecoIllustration id={item.id} />
              </motion.button>

              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.95 }}
                    transition={{ duration: 0.16 }}
                    className={cn(
                      "absolute z-50 w-56 rounded-2xl border border-emerald-900/12 bg-white/95 p-3 shadow-lg backdrop-blur-md",
                      item.id === "deco-cardboard"
                        ? "top-0"
                        : "top-1/2 -translate-y-1/2",
                      item.popoverAlign === "right" ? "right-16" : "left-16"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold text-zinc-900">
                        {item.title}
                      </p>
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => setActiveItemId(null)}
                        className="cursor-pointer rounded-full p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[10px] font-semibold text-zinc-700">
                      <span
                        className={cn("h-1.5 w-1.5 rounded-full", dotClass)}
                      />
                      <span>{item.r3Label}</span>
                    </span>

                    <p className="mt-2 text-[11px] leading-relaxed text-zinc-600">
                      {item.tip}
                    </p>

                    {isScanPage && (
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => triggerScanSample(item.presetId)}
                        className="mt-2.5 inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-emerald-800"
                      >
                        <span>Uji Sampel di Scan AI</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </>
  );
}
