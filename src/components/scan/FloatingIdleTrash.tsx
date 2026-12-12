"use client";

import { useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { ScanPresetId } from "@/lib/types";
import { cn } from "@/lib/utils";

interface IdleFloatingItem {
  id: string;
  label: string;
  presetId: ScanPresetId;
  positionClass: string;
  baseRotate: number;
  floatX: [number, number, number];
  floatY: [number, number, number];
  duration: number;
  delay: number;
}

const IDLE_FLOATING_ITEMS: IdleFloatingItem[] = [
  {
    id: "botol-pet",
    label: "Botol PET",
    presetId: "clean_pet",
    positionClass: "top-[8%] left-[5%] sm:top-[12%] sm:left-[10%]",
    baseRotate: -12,
    floatX: [0, 6, 0],
    floatY: [0, -10, 0],
    duration: 4.6,
    delay: 0,
  },
  {
    id: "kardus",
    label: "Kardus Bekas",
    presetId: "clean_cardboard",
    positionClass: "top-[9%] right-[6%] sm:top-[13%] sm:right-[11%]",
    baseRotate: 10,
    floatX: [0, -7, 0],
    floatY: [0, 9, 0],
    duration: 5.2,
    delay: 0.4,
  },
  {
    id: "kaleng",
    label: "Kaleng & Kemasan",
    presetId: "mixed_canteen",
    positionClass: "top-[44%] left-[2%] sm:left-[6%]",
    baseRotate: -8,
    floatX: [0, 5, 0],
    floatY: [0, 11, 0],
    duration: 4.9,
    delay: 0.8,
  },
  {
    id: "kulit-pisang",
    label: "Sisa Organik",
    presetId: "organic_food",
    positionClass: "bottom-[8%] left-[6%] sm:bottom-[12%] sm:left-[12%]",
    baseRotate: 14,
    floatX: [0, 7, 0],
    floatY: [0, -9, 0],
    duration: 5.5,
    delay: 0.3,
  },
  {
    id: "sachet",
    label: "Kemasan Sachet",
    presetId: "sachet_residu",
    positionClass: "bottom-[9%] right-[6%] sm:bottom-[13%] sm:right-[12%]",
    baseRotate: -11,
    floatX: [0, -6, 0],
    floatY: [0, -10, 0],
    duration: 4.4,
    delay: 0.9,
  },
  {
    id: "daun-3r",
    label: "Organik & Kompos",
    presetId: "organic_food",
    positionClass: "top-[43%] right-[2%] sm:right-[6%]",
    baseRotate: 8,
    floatX: [0, -5, 0],
    floatY: [0, -8, 0],
    duration: 5.8,
    delay: 0.6,
  },
];

function IdleTrashSvg({ id }: { id: string }) {
  if (id === "botol-pet") {
    return (
      <svg viewBox="0 0 64 64" className="h-10 w-10 drop-shadow-xs sm:h-14 sm:w-14" aria-hidden="true">
        <rect x="26" y="7" width="12" height="6" rx="2" fill="#15803D" stroke="#0F4C29" strokeWidth="2" />
        <path
          d="M27 13 L37 13 L42 22 C43 24 43 27 42 29 L41 32 L42 36 L42 52 C42 56 39 58 32 58 C25 58 22 56 22 52 L22 36 L23 32 L22 29 C21 27 21 24 22 22 Z"
          fill="#BAE6FD"
          fillOpacity="0.88"
          stroke="#0284C7"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <rect x="22.5" y="31" width="19" height="10" rx="1.2" fill="#38BDF8" fillOpacity="0.6" stroke="#0369A1" strokeWidth="1.4" />
        <path d="M27 21 L27 27 M27 44 L27 51" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
      </svg>
    );
  }

  if (id === "kardus") {
    return (
      <svg viewBox="0 0 64 64" className="h-10 w-10 drop-shadow-xs sm:h-14 sm:w-14" aria-hidden="true">
        <path d="M14 25 L32 16 L50 25 L50 47 L32 56 L14 47 Z" fill="#D4A373" stroke="#5E3E24" strokeWidth="2.1" strokeLinejoin="round" />
        <path d="M14 25 L32 34 L50 25 M32 34 L32 56" fill="none" stroke="#5E3E24" strokeWidth="2.1" strokeLinejoin="round" />
        <path d="M15 25 L32 16 L49 25 L32 33 Z" fill="#8C6239" />
        <path d="M14 25 L6 18 L23 10 L32 16 Z" fill="#E6BE94" stroke="#5E3E24" strokeWidth="1.9" strokeLinejoin="round" />
        <path d="M50 25 L58 18 L41 10 L32 16 Z" fill="#C99463" stroke="#5E3E24" strokeWidth="1.9" strokeLinejoin="round" />
      </svg>
    );
  }

  if (id === "kaleng") {
    return (
      <svg viewBox="0 0 64 64" className="h-10 w-10 drop-shadow-xs sm:h-14 sm:w-14" aria-hidden="true">
        <rect x="19" y="13" width="26" height="40" rx="5" fill="#E2E8F0" stroke="#475569" strokeWidth="2.1" />
        <ellipse cx="32" cy="14" rx="12" ry="3.5" fill="#F8FAFC" stroke="#475569" strokeWidth="1.9" />
        <rect x="20" y="24" width="24" height="16" fill="#0EA5E9" fillOpacity="0.72" />
        <path d="M25 32 L39 32" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (id === "kulit-pisang") {
    return (
      <svg viewBox="0 0 64 64" className="h-10 w-10 drop-shadow-xs sm:h-14 sm:w-14" aria-hidden="true">
        <path
          d="M31 11 L35 11 L35 20 C44 26 52 38 51 47 C43 45 38 38 33 31 C29 41 21 49 12 49 C12 39 20 28 29 20 Z"
          fill="#FDE047"
          stroke="#A16207"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M33 27 C34 35 37 45 40 53 C33 54 27 51 25 46 C27 38 29 32 33 27 Z"
          fill="#FEF08A"
          stroke="#A16207"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <rect x="30" y="9" width="6" height="4" rx="1.5" fill="#78350F" />
      </svg>
    );
  }

  if (id === "sachet") {
    return (
      <svg viewBox="0 0 64 64" className="h-10 w-10 drop-shadow-xs sm:h-14 sm:w-14" aria-hidden="true">
        <path
          d="M15 12 L49 12 L45 19 L45 45 L49 52 L15 52 L19 45 L19 19 Z"
          fill="#FB923C"
          stroke="#9A3412"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <rect x="23" y="23" width="18" height="17" rx="3.5" fill="#FFEDD5" stroke="#9A3412" strokeWidth="1.7" />
        <path d="M27 29 L37 29 M27 34 L34 34" stroke="#EA580C" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className="h-10 w-10 drop-shadow-xs sm:h-14 sm:w-14" aria-hidden="true">
      <path
        d="M32 52 C32 34 42 20 55 15 C53 31 43 43 32 47"
        fill="#6EE7B7"
        stroke="#065F46"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M32 52 C28 35 18 24 9 20 C13 34 22 43 32 47"
        fill="#A7F3D0"
        stroke="#065F46"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M32 52 L32 31" stroke="#065F46" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

interface FloatingIdleTrashProps {
  onSelectSample: (presetId: ScanPresetId) => void;
}

export function FloatingIdleTrash({ onSelectSample }: FloatingIdleTrashProps) {
  const shouldReduceMotion = Boolean(useReducedMotion());
  const draggingIdRef = useRef<string | null>(null);

  return (
    <div
      data-testid="floating-idle-trash"
      className="pointer-events-none absolute inset-0 z-[5] overflow-hidden"
    >
      {IDLE_FLOATING_ITEMS.map((item) => (
        <motion.div
          key={item.id}
          role="button"
          tabIndex={0}
          aria-label={`Coba scan sampel ${item.label}`}
          title={`Klik untuk coba scan ${item.label} (atau tarik & sentil!)`}
          drag={!shouldReduceMotion}
          dragSnapToOrigin
          dragElastic={0.65}
          dragTransition={{ bounceStiffness: 320, bounceDamping: 14 }}
          initial={{ rotate: item.baseRotate, opacity: 0.82 }}
          animate={
            shouldReduceMotion
              ? { rotate: item.baseRotate, opacity: 0.82 }
              : {
                  x: item.floatX,
                  y: item.floatY,
                  rotate: [
                    item.baseRotate,
                    item.baseRotate + 6,
                    item.baseRotate,
                  ],
                  opacity: 0.84,
                }
          }
          transition={{
            duration: item.duration,
            delay: item.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          whileHover={
            shouldReduceMotion ? undefined : { scale: 1.2, opacity: 1 }
          }
          whileTap={shouldReduceMotion ? undefined : { scale: 0.9 }}
          whileDrag={
            shouldReduceMotion
              ? undefined
              : { scale: 1.22, rotate: item.baseRotate + 24, opacity: 1 }
          }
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
            onSelectSample(item.presetId);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelectSample(item.presetId);
            }
          }}
          className={cn(
            "group pointer-events-auto absolute flex touch-none flex-col items-center rounded-2xl p-1.5 transition-shadow select-none cursor-pointer hover:bg-white/80 hover:shadow-sm active:cursor-grabbing",
            item.positionClass
          )}
        >
          <IdleTrashSvg id={item.id} />
          <span className="pointer-events-none mt-0.5 rounded-full border border-emerald-900/12 bg-white/95 px-2 py-0.5 text-[9px] font-bold whitespace-nowrap text-emerald-900 opacity-0 shadow-2xs transition-opacity group-hover:opacity-100">
            Coba Scan
          </span>
        </motion.div>
      ))}
    </div>
  );
}
