"use client";

import { useEffect, useId } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { cn } from "@/lib/utils";

export type MascotSize = "xs" | "sm" | "md" | "lg" | "hero";
export type MascotStatus = "scan" | "warn" | "alert";

interface MascotCapsuleProps {
  size?: MascotSize;
  status?: MascotStatus;
  animate?: boolean;
  showBeam?: boolean;
  interactive?: boolean;
  framedHud?: boolean;
  priority?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<MascotSize, string> = {
  xs: "h-8 w-8",
  sm: "h-12 w-12",
  md: "h-28 w-28 sm:h-32 sm:w-32",
  lg: "h-40 w-40 sm:h-48 sm:w-48",
  hero: "h-44 w-42 sm:h-52 sm:w-48",
};

interface StatusPalette {
  visorGlow: string;
  visorTop: string;
  visorBottom: string;
  visorStroke: string;
  eyeOuter: string;
  eyeInner: string;
  medallionTop: string;
  medallionBottom: string;
  chestIcon: string;
  beamTop: string;
  beamBottom: string;
  hudTag: string;
  ledBg: string;
}

const STATUS_PALETTES: Record<MascotStatus, StatusPalette> = {
  scan: {
    visorGlow: "rgba(16, 185, 129, 0.36)",
    visorTop: "rgba(52, 211, 153, 0.48)",
    visorBottom: "rgba(5, 150, 105, 0.38)",
    visorStroke: "#34D399",
    eyeOuter: "#10B981",
    eyeInner: "#A7F3D0",
    medallionTop: "#059669",
    medallionBottom: "#064E3B",
    chestIcon: "#ECFDF5",
    beamTop: "rgba(16, 185, 129, 0.34)",
    beamBottom: "rgba(16, 185, 129, 0.0)",
    hudTag: "OPTIC // SCAN",
    ledBg: "bg-[#22C55E]",
  },
  warn: {
    visorGlow: "rgba(217, 119, 6, 0.36)",
    visorTop: "rgba(251, 191, 36, 0.5)",
    visorBottom: "rgba(180, 83, 9, 0.42)",
    visorStroke: "#FBBF24",
    eyeOuter: "#F59E0B",
    eyeInner: "#FEF3C7",
    medallionTop: "#D97706",
    medallionBottom: "#78350F",
    chestIcon: "#FFFBEB",
    beamTop: "rgba(245, 158, 11, 0.3)",
    beamBottom: "rgba(245, 158, 11, 0.0)",
    hudTag: "OPTIC // WARN",
    ledBg: "bg-[#D97706]",
  },
  alert: {
    visorGlow: "rgba(220, 38, 38, 0.38)",
    visorTop: "rgba(248, 113, 113, 0.52)",
    visorBottom: "rgba(185, 28, 28, 0.44)",
    visorStroke: "#F87171",
    eyeOuter: "#EF4444",
    eyeInner: "#FEE2E2",
    medallionTop: "#DC2626",
    medallionBottom: "#7F1D1D",
    chestIcon: "#FEF2F2",
    beamTop: "rgba(239, 68, 68, 0.3)",
    beamBottom: "rgba(239, 68, 68, 0.0)",
    hudTag: "OPTIC // ALERT",
    ledBg: "bg-[#DC2626]",
  },
};

export function MascotCapsule({
  size = "md",
  status = "scan",
  animate = false,
  showBeam = false,
  interactive = false,
  framedHud = false,
  className,
}: MascotCapsuleProps) {
  const uid = useId().replace(/:/g, "");
  const shouldReduceMotion = useReducedMotion();
  const enableFloat = animate && !shouldReduceMotion;
  const palette = STATUS_PALETTES[status];

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const faceX = useSpring(rawX, { stiffness: 180, damping: 24 });
  const faceY = useSpring(rawY, { stiffness: 180, damping: 24 });
  const tiltDeg = useSpring(0, { stiffness: 160, damping: 24 });

  useEffect(() => {
    if (!interactive || shouldReduceMotion) {
      rawX.set(0);
      rawY.set(0);
      tiltDeg.set(0);
      return;
    }

    const finePointer = window.matchMedia("(pointer: fine)");
    if (!finePointer.matches) {
      return;
    }

    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      rawX.set(Math.max(-4, Math.min(4, nx * 4)));
      rawY.set(Math.max(-3, Math.min(3, ny * 3)));
      tiltDeg.set(Math.max(-3, Math.min(3, nx * 3)));
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, [interactive, shouldReduceMotion, rawX, rawY, tiltDeg]);

  const bodyGradId = `${uid}-body`;
  const armGradId = `${uid}-arm`;
  const screenGradId = `${uid}-screen`;
  const glassesGradId = `${uid}-glasses`;
  const medallionGradId = `${uid}-medallion`;
  const beamGradId = `${uid}-beam`;
  const shadowGradId = `${uid}-shadow`;
  const eyeGlowId = `${uid}-eyeGlow`;
  const showShadow = size !== "xs" && size !== "sm";

  const coreSvg = (
    <motion.div
      animate={enableFloat ? { y: [0, -7, 0] } : undefined}
      transition={
        enableFloat
          ? { duration: 4.2, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }
          : undefined
      }
      style={interactive && !shouldReduceMotion ? { rotate: tiltDeg } : undefined}
      className={cn(
        "relative flex shrink-0 select-none items-center justify-center",
        SIZE_CLASSES[size],
        !framedHud && className
      )}
    >
      {/* Optional AR Scan Cone projecting downwards from AR glasses */}
      {showBeam && (
        <svg
          aria-hidden="true"
          viewBox="0 0 240 160"
          className="pointer-events-none absolute top-[44%] left-1/2 z-0 h-32 w-56 -translate-x-1/2 sm:h-40 sm:w-68"
        >
          <defs>
            <linearGradient id={beamGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.beamTop} />
              <stop offset="100%" stopColor={palette.beamBottom} />
            </linearGradient>
          </defs>
          <polygon points="82,0 158,0 232,160 8,160" fill={`url(#${beamGradId})`} />
        </svg>
      )}

      {/* 3D Studio-Shaded Capsule Robot SVG — strictly NO leaf or sprout on head */}
      <svg
        role="img"
        aria-label="Maskot optik robot kapsul putih berkacamata AR"
        viewBox="0 0 220 245"
        className="relative z-10 h-full w-full overflow-visible"
      >
        <defs>
          <radialGradient id={bodyGradId} cx="35%" cy="22%" r="76%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="58%" stopColor="#F1F5F9" />
            <stop offset="86%" stopColor="#E2E8F0" />
            <stop offset="100%" stopColor="#CBD5E1" />
          </radialGradient>

          <linearGradient id={armGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#E2E8F0" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>

          <linearGradient id={screenGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#091118" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>

          <linearGradient id={glassesGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.visorTop} />
            <stop offset="100%" stopColor={palette.visorBottom} />
          </linearGradient>

          <linearGradient id={medallionGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={palette.medallionTop} />
            <stop offset="100%" stopColor={palette.medallionBottom} />
          </linearGradient>

          <radialGradient id={shadowGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#0F172A" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
          </radialGradient>

          <filter id={eyeGlowId} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {showShadow && (
          <ellipse cx="110" cy="230" rx="52" ry="9.5" fill={`url(#${shadowGradId})`} />
        )}

        {/* Cute 3D Floating Stubby Capsule Arms (Left & Right) */}
        <g transform="rotate(8 30 162)">
          <ellipse cx="38" cy="164" rx="8" ry="22" fill="#94A3B8" opacity="0.22" />
          <rect
            x="17"
            y="133"
            width="24"
            height="56"
            rx="12"
            fill={`url(#${armGradId})`}
            stroke="#CBD5E1"
            strokeWidth="1.2"
          />
          <line x1="23" y1="142" x2="23" y2="176" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
        </g>

        <g transform="rotate(-8 190 162)">
          <ellipse cx="182" cy="164" rx="8" ry="22" fill="#94A3B8" opacity="0.22" />
          <rect
            x="179"
            y="133"
            width="24"
            height="56"
            rx="12"
            fill={`url(#${armGradId})`}
            stroke="#CBD5E1"
            strokeWidth="1.2"
          />
          <line x1="185" y1="142" x2="185" y2="176" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
        </g>

        {/* Matte White 3D Capsule Torso (Clean top dome, strictly NO leaf) */}
        <rect
          x="46"
          y="16"
          width="128"
          height="198"
          rx="64"
          fill={`url(#${bodyGradId})`}
          stroke="#E2E8F0"
          strokeWidth="2"
        />

        {/* Top-Left Studio Rim Highlight */}
        <path
          d="M 66 44 C 82 26, 138 26, 154 44"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="4"
          strokeLinecap="round"
          opacity="0.9"
        />

        {/* Deep Glossy Black Recessed Face Visor */}
        <rect
          x="60"
          y="46"
          width="100"
          height="74"
          rx="36"
          fill={`url(#${screenGradId})`}
          stroke="#334155"
          strokeWidth="2"
        />

        <path
          d="M 74 60 C 86 52, 132 52, 144 60"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.24"
        />

        {/* Sleek Glowing Neon-Emerald Visor Eyes & Smile */}
        <motion.g
          style={
            interactive && !shouldReduceMotion
              ? { x: faceX, y: faceY }
              : undefined
          }
          filter={`url(#${eyeGlowId})`}
        >
          {/* Left Sleek Horizontal Visor Eye */}
          <rect x="78" y="74" width="22" height="10" rx="5" fill={palette.eyeOuter} />
          <rect x="81" y="76.5" width="16" height="5" rx="2.5" fill={palette.eyeInner} />

          {/* Right Sleek Horizontal Visor Eye */}
          <rect x="120" y="74" width="22" height="10" rx="5" fill={palette.eyeOuter} />
          <rect x="123" y="76.5" width="16" height="5" rx="2.5" fill={palette.eyeInner} />

          {status === "alert" ? (
            <path
              d="M 101 103 Q 110 98 119 103"
              fill="none"
              stroke={palette.eyeInner}
              strokeWidth="3"
              strokeLinecap="round"
            />
          ) : status === "warn" ? (
            <line
              x1="101"
              y1="101"
              x2="119"
              y2="101"
              stroke={palette.eyeInner}
              strokeWidth="3"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M 101 99 Q 110 105 119 99"
              fill="none"
              stroke={palette.eyeInner}
              strokeWidth="3"
              strokeLinecap="round"
            />
          )}
        </motion.g>

        {/* Wrap-Around Translucent 3D Glowing AR Goggles */}
        <g>
          <path
            d="M 38 69 C 38 61, 45 56, 54 56 L 166 56 C 175 56, 182 61, 182 69 L 179 90 C 178 97, 171 101, 163 101 L 130 101 C 124 101, 120 96, 116 92 C 112.5 89, 107.5 89, 104 92 C 100 96, 96 101, 90 101 L 57 101 C 49 101, 42 97, 41 90 Z"
            fill={palette.visorGlow}
            opacity="0.48"
          />
          <path
            d="M 41 69 C 41 63, 47 58.5, 55 58.5 L 165 58.5 C 173 58.5, 179 63, 179 69 L 176.5 88.5 C 175.5 94.5, 170 98, 162.5 98 L 129.5 98 C 124.5 98, 120.5 94, 116.5 90 C 113 86.5, 107 86.5, 103.5 90 C 99.5 94, 95.5 98, 90.5 98 L 57.5 98 C 50 98, 44.5 94.5, 43.5 88.5 Z"
            fill={`url(#${glassesGradId})`}
            stroke={palette.visorStroke}
            strokeWidth="2.2"
          />
          <path
            d="M 54 63 L 166 63"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.65"
          />
        </g>

        {/* Circular Dark-Emerald Chest Medallion with Bright Recycle Emblem */}
        <circle
          cx="110"
          cy="164"
          r="21"
          fill={`url(#${medallionGradId})`}
          stroke="#6EE7B7"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        <g transform="translate(110, 164) scale(0.84)" fill={palette.chestIcon}>
          <path d="M -2 -18 L 9 -18 L 15 -7 L 19 -9 L 15 0 L 5 -2 L 9 -4 L 4 -12 L -5 -12 Z" />
          <path d="M 16 4 L 11 14 L -1 14 L -1 18 L -8 10 L -1 2 L -1 6 L 7 6 L 11 -1 Z" />
          <path d="M -9 12 L -16 1 L -10 -9 L -14 -11 L -4 -14 L -2 -4 L -6 -6 L -10 1 L -5 8 Z" />
        </g>
      </svg>
    </motion.div>
  );

  if (!framedHud) {
    return coreSvg;
  }

  return (
    <div
      className={cn(
        "relative flex flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-[#FAFAFA] p-2.5",
        className
      )}
    >
      {/* Precision Optical Instrument Corner Brackets */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1 left-1.5 font-mono text-[9px] leading-none text-zinc-400"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1 right-1.5 font-mono text-[9px] leading-none text-zinc-400"
      >
        +
      </span>
      <div className="mb-1 flex w-full items-center justify-between gap-1.5 px-1">
        <span className="font-mono text-[8.5px] font-semibold tracking-widest text-zinc-500 uppercase">
          {palette.hudTag}
        </span>
        <span className={cn("h-1.5 w-1.5 rounded-full", palette.ledBg)} />
      </div>
      {coreSvg}
    </div>
  );
}
