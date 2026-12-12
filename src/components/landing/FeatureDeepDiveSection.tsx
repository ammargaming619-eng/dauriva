"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  type MotionValue,
} from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Box,
  CheckCircle2,
  Layers,
  Recycle,
  RotateCw,
  Trophy,
  Volume2,
} from "lucide-react";
import { cn } from "@/lib/utils";

const GalleryDiorama3D = dynamic(
  () =>
    import("@/components/landing/GalleryDiorama3D").then(
      (mod) => mod.GalleryDiorama3D
    ),
  {
    ssr: false,
    loading: () => (
      <div className="mx-auto h-[340px] w-full max-w-[480px] animate-pulse rounded-3xl bg-emerald-50/55" />
    ),
  }
);

interface FeatureSpec {
  id: string;
  stepNumber: string;
  badge: string;
  badgeClass: string;
  nodeClass: string;
  title: string;
  bullets: [string, string, string];
  ctaLabel: string;
  ctaHref: string;
  visualPosition: "left" | "right";
  renderVisual: (reducedMotion: boolean) => ReactNode;
}

const REPORT_BAR_HEIGHTS = [34, 52, 46, 70, 60, 84, 74, 96];

/**
 * 01 • AI VISION AGENT: Sleek Tall Isometric 3D Smartphone Flip + Bold AR Pop-Out Objects
 */
function ScanPhoneFlip3D({ reducedMotion }: { reducedMotion: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(stageRef, { once: false, amount: 0.3 });
  const [isOpenState, setIsOpenState] = useState(false);
  const uid = useId().replace(/:/g, "");

  useEffect(() => {
    if (reducedMotion) return;
    if (!isInView) {
      const resetId = window.setTimeout(() => setIsOpenState(false), 0);
      return () => window.clearTimeout(resetId);
    }

    const openTimer = window.setTimeout(() => setIsOpenState(true), 420);
    let reopenTimer: number | undefined;
    const loopId = window.setInterval(() => {
      setIsOpenState(false);
      reopenTimer = window.setTimeout(() => setIsOpenState(true), 1200);
    }, 4800);

    return () => {
      window.clearTimeout(openTimer);
      if (reopenTimer) window.clearTimeout(reopenTimer);
      window.clearInterval(loopId);
    };
  }, [isInView, reducedMotion]);

  const isOpen = reducedMotion || isOpenState;

  return (
    <div
      ref={stageRef}
      className="relative mx-auto flex h-[360px] w-full max-w-[440px] items-center justify-center sm:h-[395px]"
    >
      <div
        style={{ perspective: "1200px" }}
        className="relative flex h-full w-full items-center justify-center"
      >
        {/* Soft Isometric Studio Shadow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-5 h-12 w-60 -rotate-12 rounded-full bg-slate-900/18 blur-xl"
        />

        {/* Tall 9:19 Isometric Dark-Titanium Smartphone */}
        <motion.div
          animate={
            reducedMotion
              ? { rotateX: 38, rotateY: -16, rotateZ: 32 }
              : {
                  rotateX: isOpen ? 38 : 44,
                  rotateY: isOpen ? -16 : -10,
                  rotateZ: isOpen ? 32 : 26,
                }
          }
          transition={{ type: "spring", stiffness: 165, damping: 20 }}
          style={{ transformStyle: "preserve-3d" }}
          className="relative h-[348px] w-[184px] sm:h-[372px] sm:w-[198px]"
        >
          {/* Metallic Side/Bottom Titanium Thickness Layer + USB-C Detail */}
          <div
            aria-hidden="true"
            className="absolute inset-0 -translate-x-2 translate-y-3 rounded-[36px] border border-slate-500/50 bg-gradient-to-br from-slate-500 via-slate-700 to-slate-900 shadow-[0_26px_44px_-12px_rgba(15,23,42,0.5)]"
          >
            <div className="absolute right-0 bottom-1.5 left-0 flex items-center justify-center gap-2">
              <span className="h-1 w-1 rounded-full bg-slate-950" />
              <span className="h-1.5 w-6 rounded-full bg-slate-950/90 ring-1 ring-slate-500/40" />
              <span className="h-1 w-1 rounded-full bg-slate-950" />
            </div>
          </div>

          {/* Side Volume / Power Metallic Keys */}
          <span
            aria-hidden="true"
            className="absolute top-20 -left-1 h-8 w-1 rounded-l bg-slate-500"
          />
          <span
            aria-hidden="true"
            className="absolute top-30 -left-1 h-10 w-1 rounded-l bg-slate-500"
          />

          {/* Main Smartphone Frame */}
          <div className="relative h-full w-full rounded-[36px] border-[2.5px] border-slate-400/65 bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 p-2">
            {/* Tall Edge-to-Edge Camera Screen */}
            <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[29px] border border-slate-700/80 bg-gradient-to-b from-[#16212C] via-[#132924] to-[#0E171D]">
              {/* Top Camera Bar + Dynamic Island */}
              <div className="relative z-10 flex items-center justify-between px-3 pt-2.5">
                <span className="h-4 w-4 rounded-full border border-white/25 bg-white/10" />
                <div className="flex h-4 w-16 items-center justify-end rounded-full bg-black px-1.5 shadow-inner">
                  <span className="h-2 w-2 rounded-full bg-emerald-950 ring-1 ring-emerald-400/40" />
                </div>
                <span className="h-3.5 w-3.5 rounded-full border border-white/20 bg-white/10" />
              </div>

              {/* Center Holographic Camera Viewfinder Glow */}
              <motion.div
                aria-hidden="true"
                animate={{
                  opacity: isOpen ? 0.85 : 0.2,
                  scale: isOpen ? 1.05 : 0.85,
                }}
                transition={{ duration: 0.45 }}
                className="pointer-events-none mx-auto my-auto h-40 w-32 rounded-2xl bg-emerald-400/18 blur-xl"
              />

              {/* Authentic Bottom iOS Camera Footer */}
              <div className="relative z-10 bg-black/55 px-3 pt-2 pb-3 backdrop-blur-xs">
                <div className="flex items-center justify-center gap-3 font-mono text-[7px] font-bold tracking-wider uppercase">
                  <span className="text-white/55">VIDEO</span>
                  <span className="text-amber-300">PHOTO</span>
                  <span className="text-white/55">PORTRAIT</span>
                </div>
                <div className="mt-2 flex items-center justify-between px-2">
                  <span className="h-6 w-6 rounded-md border border-white/30 bg-emerald-900/70" />
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-white/20 p-0.5 shadow-sm">
                    <span className="h-full w-full rounded-full bg-white" />
                  </span>
                  <span className="h-6 w-6 rounded-full border border-white/25 bg-white/10" />
                </div>
              </div>
            </div>
          </div>

          {/* 3D Hinged Tall Titanium Cover (Folds Open Automatically) */}
          <motion.div
            initial={false}
            animate={{
              rotateX: isOpen ? -158 : 0,
              opacity: isOpen ? 0 : 1,
            }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            style={{
              transformOrigin: "top center",
              transformStyle: "preserve-3d",
            }}
            className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center rounded-[36px] border-2 border-slate-500/80 bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 shadow-2xl"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/40 bg-emerald-500/15">
              <Recycle className="h-6 w-6 text-emerald-400" aria-hidden="true" />
            </div>
            <p className="mt-3 font-mono text-[10px] font-bold tracking-[0.2em] text-emerald-300 uppercase">
              DAURIVA • CAM
            </p>
            <p className="mt-1 font-mono text-[9px] tracking-wider text-slate-400">
              AR SCANNER READY
            </p>
          </motion.div>
        </motion.div>

        {/* Bold 3D AR Pop-Out Objects Floating Over the Tall Smartphone */}
        <div className="pointer-events-none absolute inset-0 z-30">
          {/* Top-Center Floating Fresh Double Green Leaves */}
          <motion.div
            animate={{
              y: isOpen ? 0 : 18,
              scale: isOpen ? 1 : 0.6,
              opacity: isOpen ? 1 : 0,
            }}
            transition={{ type: "spring", stiffness: 200, damping: 18, delay: isOpen ? 0.14 : 0 }}
            className="absolute top-3 left-[36%]"
          >
            <svg viewBox="0 0 72 56" aria-hidden="true" className="h-14 w-16 drop-shadow-lg">
              <path d="M12 46 C6 24, 22 6, 40 6 C44 26, 30 44, 12 46 Z" fill="#16A34A" />
              <path d="M12 46 C22 32, 30 20, 38 10" fill="none" stroke="#DCFCE7" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M28 48 C28 24, 46 8, 66 14 C62 34, 46 48, 28 48 Z" fill="#22C55E" />
              <path d="M28 48 C40 36, 52 24, 62 17" fill="none" stroke="#ECFDF5" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </motion.div>

          {/* Left-Center: Large Blue PET Bottle in Emerald AR Frame + "REUSE • RECYCLE" + "+30 Poin" */}
          <motion.div
            animate={{
              y: isOpen ? 0 : 24,
              scale: isOpen ? 1 : 0.65,
              opacity: isOpen ? 1 : 0,
            }}
            transition={{ type: "spring", stiffness: 190, damping: 18, delay: isOpen ? 0.18 : 0 }}
            className="absolute top-[20%] left-[5%] flex flex-col items-start gap-1.5 sm:left-[7%]"
          >
            <span className="ml-6 rounded-full border border-emerald-200 bg-white/95 px-2.5 py-0.5 font-mono text-[9px] font-bold tracking-wider text-emerald-800 uppercase shadow-sm backdrop-blur-sm">
              REUSE • RECYCLE
            </span>
            <div className="flex items-center">
              <span className="relative z-10 -mr-4 rounded-xl border border-white/80 bg-white/95 px-2.5 py-1.5 text-xs font-extrabold text-zinc-900 shadow-lg backdrop-blur-sm">
                +30 Poin
              </span>
              <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-400/12 px-2.5 py-2 shadow-[0_12px_28px_rgba(16,185,129,0.28)] backdrop-blur-[1px]">
                <svg viewBox="0 0 68 112" aria-hidden="true" className="h-28 w-16 -rotate-12 drop-shadow-md">
                  <defs>
                    <linearGradient id={`${uid}-botBig`} x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#60A5FA" />
                      <stop offset="38%" stopColor="#E0F2FE" />
                      <stop offset="76%" stopColor="#2563EB" />
                      <stop offset="100%" stopColor="#1D4ED8" />
                    </linearGradient>
                  </defs>
                  <rect x="25" y="6" width="18" height="8" rx="3" fill="#1E40AF" />
                  <path
                    d="M16 36 L25 18 L43 18 L52 36 L52 98 Q34 106 16 98 Z"
                    fill={`url(#${uid}-botBig)`}
                    stroke="#1D4ED8"
                    strokeWidth="1.3"
                  />
                  <ellipse cx="34" cy="48" rx="17" ry="3.2" fill="none" stroke="#DBEAFE" strokeWidth="1" />
                  <ellipse cx="34" cy="64" rx="17" ry="3.2" fill="none" stroke="#DBEAFE" strokeWidth="1" />
                  <ellipse cx="34" cy="80" rx="17" ry="3.2" fill="none" stroke="#DBEAFE" strokeWidth="1" />
                  <line x1="23" y1="34" x2="23" y2="94" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeOpacity="0.88" />
                </svg>
              </div>
            </div>
          </motion.div>

          {/* Center: Open Cardboard Box With Sprouting Leaves Inside Sky-Blue AR Frame */}
          <motion.div
            animate={{
              y: isOpen ? 0 : 24,
              scale: isOpen ? 1 : 0.65,
              opacity: isOpen ? 1 : 0,
            }}
            transition={{ type: "spring", stiffness: 190, damping: 18, delay: isOpen ? 0.24 : 0 }}
            className="absolute top-[24%] left-[44%] sm:left-[46%]"
          >
            <div className="rounded-2xl border-2 border-sky-400 bg-sky-400/12 p-2 shadow-[0_12px_28px_rgba(56,189,248,0.28)] backdrop-blur-[1px]">
              <svg viewBox="0 0 92 88" aria-hidden="true" className="h-20 w-22 drop-shadow-md">
                {/* Sprouting Leaves */}
                <path d="M38 30 C32 16, 40 6, 52 8 C52 20, 46 28, 38 30 Z" fill="#22C55E" />
                <path d="M46 32 C46 16, 60 10, 68 18 C62 28, 54 32, 46 32 Z" fill="#16A34A" />
                {/* Open Top Flaps */}
                <polygon points="18,32 46,20 74,32 46,44" fill="#A1623B" />
                <polygon points="10,24 22,30 46,20 34,14" fill="#E6B88A" stroke="#8B5A2B" strokeWidth="0.9" />
                <polygon points="82,24 70,30 46,20 58,14" fill="#D1955A" stroke="#8B5A2B" strokeWidth="0.9" />
                {/* Box Front Faces */}
                <polygon points="18,32 46,44 46,72 18,60" fill="#C98A4E" stroke="#7C4B24" strokeWidth="1" />
                <polygon points="46,44 74,32 74,60 46,72" fill="#9A5F2C" stroke="#693E1B" strokeWidth="1" />
                <polygon points="14,38 42,50 46,44 18,32" fill="#F3C794" stroke="#8B5A2B" strokeWidth="0.9" />
                <polygon points="78,38 50,50 46,44 74,32" fill="#E6B88A" stroke="#8B5A2B" strokeWidth="0.9" />
              </svg>
            </div>
          </motion.div>

          {/* Bottom-Right: Open Cardboard Box Pop-Out + "+30 Poin" Pill */}
          <motion.div
            animate={{
              y: isOpen ? 0 : 28,
              scale: isOpen ? 1 : 0.65,
              opacity: isOpen ? 1 : 0,
            }}
            transition={{ type: "spring", stiffness: 190, damping: 18, delay: isOpen ? 0.3 : 0 }}
            className="absolute right-[3%] bottom-3 flex flex-col items-start sm:right-[6%]"
          >
            <span className="relative z-10 -mb-2.5 ml-1 rounded-xl border border-white/80 bg-white/95 px-2.5 py-1 text-xs font-extrabold text-zinc-900 shadow-lg backdrop-blur-sm">
              +30 Poin
            </span>
            <div className="rounded-2xl border-2 border-sky-400 bg-sky-400/12 p-2 shadow-[0_12px_28px_rgba(56,189,248,0.28)] backdrop-blur-[1px]">
              <svg viewBox="0 0 92 80" aria-hidden="true" className="h-18 w-20 drop-shadow-md">
                <polygon points="18,26 46,14 74,26 46,38" fill="#8B5A2B" />
                <polygon points="10,18 22,24 46,14 34,8" fill="#E6B88A" stroke="#8B5A2B" strokeWidth="0.9" />
                <polygon points="82,18 70,24 46,14 58,8" fill="#D1955A" stroke="#8B5A2B" strokeWidth="0.9" />
                <polygon points="18,26 46,38 46,66 18,54" fill="#C98A4E" stroke="#7C4B24" strokeWidth="1" />
                <polygon points="46,38 74,26 74,54 46,66" fill="#9A5F2C" stroke="#693E1B" strokeWidth="1" />
                <polygon points="14,32 42,44 46,38 18,26" fill="#F3C794" stroke="#8B5A2B" strokeWidth="0.9" />
                <polygon points="78,32 50,44 46,38 74,26" fill="#E6B88A" stroke="#8B5A2B" strokeWidth="0.9" />
              </svg>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

/**
 * 02 • STUDIO PERAKITAN 3D: Simulasi Pot Hidroponik 3D + Garis Potong AR + Kontrol Rotasi & Exploded View
 */
function StudioAssemblyMockup3D({ reducedMotion }: { reducedMotion: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(stageRef, { once: false, amount: 0.3 });
  const [autoRotate, setAutoRotate] = useState(true);
  const [exploded, setExploded] = useState(false);

  const active = isInView || reducedMotion;

  return (
    <div ref={stageRef} className="relative mx-auto flex w-full max-w-[450px] flex-col items-center">
      <div
        className="relative w-full overflow-hidden rounded-[28px] border-[3px] border-slate-700 bg-[#0F172A] bg-gradient-to-br from-[#0F172A] via-[#0B2520] to-[#061813] p-4 shadow-[0_26px_52px_-16px_rgba(15,23,42,0.45)]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(34,211,238,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.08) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
        />
        {/* Header HUD */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono font-bold">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-emerald-200">
              <Box className="h-3 w-3 text-cyan-300" aria-hidden="true" />
              STUDIO 3D // 02
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-300/90">
              <Volume2 className="h-3 w-3 text-emerald-400" aria-hidden="true" />
              Riva AI • Panduan Suara
            </span>
          </div>
          <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-slate-200">
            Langkah 1–4
          </span>
        </div>

        {/* Center 3D Assembly Stage */}
        <div
          style={{ perspective: "1100px" }}
          className="relative my-3 flex h-[220px] w-full items-center justify-center sm:h-[235px]"
        >
          {/* Ambient Cyan/Emerald Backlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute h-40 w-40 rounded-full bg-emerald-400/15 blur-2xl"
          />

          {/* Glowing AR Cut-Line Ring */}
          <motion.div
            aria-hidden="true"
            animate={
              reducedMotion
                ? undefined
                : {
                    scale: exploded ? [1.05, 1.12, 1.05] : [0.96, 1.04, 0.96],
                    opacity: [0.55, 0.95, 0.55],
                  }
            }
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute h-16 w-48 -rotate-3 rounded-full border-2 border-dashed border-cyan-400/80 shadow-[0_0_16px_rgba(34,211,238,0.45)]"
          />

          {/* 3D Rotating Hydroponic PET Pot Object */}
          <motion.div
            animate={
              reducedMotion
                ? { scale: exploded ? 1.06 : 1 }
                : {
                    rotateY: autoRotate && active ? [-14, 14, -14] : 0,
                    y: exploded ? -12 : [0, -6, 0],
                    scale: exploded ? 1.07 : 1,
                  }
            }
            transition={
              autoRotate && active && !reducedMotion
                ? {
                    rotateY: { duration: 4.8, repeat: Infinity, ease: "easeInOut" },
                    y: { duration: 3.2, repeat: Infinity, ease: "easeInOut" },
                    scale: { type: "spring", stiffness: 220, damping: 18 },
                  }
                : { type: "spring", stiffness: 220, damping: 18 }
            }
            style={{ transformStyle: "preserve-3d" }}
            className="relative z-10 h-44 w-44 overflow-hidden rounded-2xl border border-emerald-400/35 shadow-[0_18px_28px_rgba(16,185,129,0.28)] sm:h-48 sm:w-48"
          >
            <Image
              src="/images/studio-olah-pet-pot.png"
              alt="Simulasi perakitan Pot Hidroponik 3D dari botol PET"
              width={512}
              height={512}
              loading="lazy"
              decoding="async"
              sizes="(max-width: 640px) 176px, 192px"
              draggable={false}
              className="h-full w-full select-none object-cover"
            />
          </motion.div>

          {/* Interactive Exploded Part Callouts */}
          <motion.span
            animate={{ y: exploded ? -10 : 0, x: exploded ? -6 : 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 18 }}
            className="pointer-events-none absolute top-3 left-2 z-20 rounded-full border border-emerald-400/40 bg-slate-900/90 px-2.5 py-1 text-[10px] font-bold text-emerald-200 shadow-md"
          >
            Corong + Bibit
          </motion.span>
          <motion.span
            animate={{ x: exploded ? 8 : 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 18 }}
            className="pointer-events-none absolute top-1/2 right-1 z-20 -translate-y-1/2 rounded-full border border-cyan-400/50 bg-cyan-950/90 px-2.5 py-1 font-mono text-[9.5px] font-bold text-cyan-200 shadow-md"
          >
            Garis Potong AR
          </motion.span>
          <motion.span
            animate={{ y: exploded ? 10 : 0, x: exploded ? -6 : 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 18 }}
            className="pointer-events-none absolute bottom-3 left-2 z-20 rounded-full border border-white/20 bg-slate-900/90 px-2.5 py-1 text-[10px] font-bold text-slate-200 shadow-md"
          >
            Sumbu &amp; Reservoir PET
          </motion.span>
        </div>

        {/* Bottom Studio Interactive Controls */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold transition-colors",
                autoRotate
                  ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-200"
                  : "border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
              )}
            >
              <RotateCw className="h-3 w-3" aria-hidden="true" />
              <span>Putar 360°</span>
            </button>
            <button
              type="button"
              onClick={() => setExploded((v) => !v)}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold transition-colors",
                exploded
                  ? "border-amber-400/60 bg-amber-500/20 text-amber-200"
                  : "border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
              )}
            >
              <Layers className="h-3 w-3" aria-hidden="true" />
              <span>Exploded View</span>
            </button>
          </div>
          <span className="font-mono text-[9.5px] font-semibold text-slate-300">
            Botol PET • Kardus • Kaleng
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * 04 • PETA & ROUTING SE-DIY: Pin Drop + Smart Fallback Routing 5 Kabupaten/Kota Se-DIY
 */
function GeoMapPinDrop3D({ reducedMotion }: { reducedMotion: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(stageRef, { once: false, amount: 0.35 });
  const [dropCycle, setDropCycle] = useState(0);

  useEffect(() => {
    if (!isInView || reducedMotion) return;
    const loopId = window.setInterval(() => {
      setDropCycle((n) => n + 1);
    }, 5400);
    return () => window.clearInterval(loopId);
  }, [isInView, reducedMotion]);

  const active = isInView || reducedMotion;

  return (
    <div ref={stageRef} className="relative mx-auto flex w-full max-w-[460px] flex-col items-center">
      <div
        key={dropCycle}
        className="relative w-full py-6"
      >
        {/* DIY 3D Topographic Relief Map */}
        <div className="relative w-full">
          <Image
            src="/images/bantul-3d-relief-map.png"
            alt="Peta 3D rute Bank Sampah dan TPS3R se-DIY dengan Smart Fallback Routing"
            width={1219}
            height={496}
            loading="lazy"
            decoding="async"
            sizes="(max-width: 640px) 100vw, 460px"
            draggable={false}
            className="h-auto w-full select-none object-contain drop-shadow-[0_22px_32px_rgba(6,78,59,0.16)]"
          />

          {/* SVG Self-Drawing Neon Diversion Route & Full Location Alert */}
          <svg
            viewBox="0 0 460 190"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {/* Red Blocked Hazard Zone */}
            <motion.ellipse
              cx="354"
              cy="64"
              rx="42"
              ry="19"
              fill="#EF4444"
              initial={{ opacity: reducedMotion ? 0.32 : 0, scale: 0.7 }}
              animate={active ? { opacity: 0.34, scale: 1 } : undefined}
              transition={{ duration: 0.45, delay: 0.42 }}
            />

            {/* Blocked Dashed Red Spur */}
            <motion.path
              d="M 235 104 Q 296 86 354 64"
              fill="none"
              stroke="#DC2626"
              strokeOpacity="0.65"
              strokeWidth="2.5"
              strokeDasharray="5 5"
              initial={{ pathLength: reducedMotion ? 1 : 0 }}
              animate={active ? { pathLength: 1 } : undefined}
              transition={{ duration: 0.65, delay: 0.45, ease: "easeOut" }}
            />

            {/* Active Green Fallback Route */}
            <motion.path
              d="M 118 82 C 156 122, 198 118, 235 104 C 266 92, 286 116, 310 124"
              fill="none"
              stroke="#10B981"
              strokeOpacity="0.25"
              strokeWidth="9"
              strokeLinecap="round"
              initial={{ pathLength: reducedMotion ? 1 : 0 }}
              animate={active ? { pathLength: 1 } : undefined}
              transition={{ duration: 0.9, delay: 0.35, ease: "easeOut" }}
            />
            <motion.path
              d="M 118 82 C 156 122, 198 118, 235 104 C 266 92, 286 116, 310 124"
              fill="none"
              stroke="#22C55E"
              strokeWidth="3.5"
              strokeLinecap="round"
              initial={{ pathLength: reducedMotion ? 1 : 0 }}
              animate={active ? { pathLength: 1 } : undefined}
              transition={{ duration: 0.9, delay: 0.35, ease: "easeOut" }}
            />
          </svg>

          {/* Dropping Pin 1: Emerald Bank Sampah Tersedia */}
          <motion.div
            initial={reducedMotion ? false : { y: -56, opacity: 0 }}
            animate={active ? { y: 0, opacity: 1 } : undefined}
            transition={{ type: "spring", stiffness: 280, damping: 14, delay: 0.05 }}
            className="absolute top-[24%] left-[23%] flex -translate-x-1/2 -translate-y-full flex-col items-center"
          >
            <span className="mb-1 whitespace-nowrap rounded-full bg-emerald-700 px-2 py-0.5 text-[9.5px] font-bold text-white shadow-md">
              Tersedia • Se-DIY
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-gradient-to-b from-emerald-400 to-emerald-700 text-white shadow-lg">
              <span className="h-2.5 w-2.5 rounded-full bg-white" />
            </div>
          </motion.div>

          {/* Dropping Pin 2: Emerald TPS3R Center */}
          <motion.div
            initial={reducedMotion ? false : { y: -56, opacity: 0 }}
            animate={active ? { y: 0, opacity: 1 } : undefined}
            transition={{ type: "spring", stiffness: 280, damping: 14, delay: 0.22 }}
            className="absolute top-[52%] left-[51%] -translate-x-1/2 -translate-y-full"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-gradient-to-b from-emerald-400 to-emerald-700 text-white shadow-lg">
              <span className="h-2.5 w-2.5 rounded-full bg-white" />
            </div>
          </motion.div>

          {/* Dropping Pin 3: Crimson Full Capacity Alert Badge */}
          <motion.div
            initial={reducedMotion ? false : { y: -64, opacity: 0 }}
            animate={active ? { y: 0, opacity: 1 } : undefined}
            transition={{ type: "spring", stiffness: 280, damping: 14, delay: 0.38 }}
            className="absolute top-[22%] right-[14%] flex flex-col items-center"
          >
            <span className="mb-1 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-md">
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
              Penuh • Alih Rute
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-gradient-to-b from-rose-400 to-rose-700 shadow-lg">
              <span className="h-2.5 w-2.5 rounded-full bg-white" />
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

/**
 * 05 • RAPOR HIJAU SEKOLAH: Growing Bar Chart Tablet + Auto-Flipping 3D Non-Cash Trophy Card
 */
function GreenReportFlip3D({ reducedMotion }: { reducedMotion: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(stageRef, { once: false, amount: 0.35 });
  const [isFlipped, setIsFlipped] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;
    if (!isInView) {
      const resetId = window.setTimeout(() => setIsFlipped(false), 0);
      return () => window.clearTimeout(resetId);
    }
    const loopId = window.setInterval(() => {
      setIsFlipped((prev) => !prev);
    }, 3200);
    return () => window.clearInterval(loopId);
  }, [isInView, reducedMotion]);

  const active = isInView || reducedMotion;

  return (
    <div ref={stageRef} className="relative mx-auto flex w-full max-w-[450px] flex-col items-center">
      <div
        style={{ perspective: "1100px" }}
        className="relative flex w-full items-center justify-center py-4 pb-10"
      >
        {/* Angled 3D Dashboard Tablet */}
        <motion.div
          initial={reducedMotion ? false : { rotateY: -14, rotateX: 8 }}
          animate={active ? { rotateY: -9, rotateX: 6 } : undefined}
          transition={{ duration: 0.65, ease: "easeOut" }}
          className="relative w-[300px] rounded-[24px] border-[3px] border-slate-700 bg-slate-900 p-2.5 shadow-[0_26px_52px_-16px_rgba(15,23,42,0.4)] sm:w-[336px]"
        >
          <div className="rounded-[18px] bg-white p-3.5">
            {/* Tablet Header */}
            <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span className="text-[11px] font-bold text-zinc-900">
                  Dashboard Dampak Se-DIY
                </span>
              </div>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[9px] font-bold text-emerald-700">
                LIVE
              </span>
            </div>

            {/* Ascending Emerald Bar Chart */}
            <div className="mt-3 flex h-28 items-end justify-between gap-2 rounded-xl bg-emerald-50/55 px-3 pt-4 pb-2">
              {REPORT_BAR_HEIGHTS.map((heightPct, idx) => (
                <div key={idx} className="flex h-full flex-1 items-end">
                  <motion.div
                    initial={{ scaleY: reducedMotion ? 1 : 0 }}
                    animate={active ? { scaleY: 1 } : undefined}
                    transition={{
                      duration: 0.55,
                      delay: reducedMotion ? 0 : 0.06 * idx,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{
                      height: `${heightPct}%`,
                      transformOrigin: "bottom center",
                    }}
                    className={cn(
                      "w-full rounded-t-md",
                      idx % 2 === 0
                        ? "bg-gradient-to-t from-emerald-600 to-emerald-400"
                        : "bg-gradient-to-t from-teal-700 to-emerald-500"
                    )}
                  />
                </div>
              ))}
            </div>

            {/* Bottom Mini Stats Row */}
            <div className="mt-2.5 flex items-center justify-between text-[10px] text-zinc-500">
              <span>Reduksi Emisi CO₂ &amp; Pilah 3R</span>
              <span className="font-mono font-bold text-emerald-700">-312 kg CO₂</span>
            </div>
          </div>
        </motion.div>

        {/* Double-Sided 3D Flippable Non-Cash Trophy Card */}
        <div
          style={{ perspective: "1000px" }}
          className="absolute right-1 bottom-2 z-30 h-32 w-48 sm:right-2 sm:w-52"
        >
          <motion.button
            type="button"
            onClick={() => setIsFlipped((prev) => !prev)}
            animate={{ rotateY: isFlipped ? 180 : 0 }}
            transition={
              reducedMotion
                ? { duration: 0.1 }
                : { type: "spring", stiffness: 190, damping: 20 }
            }
            style={{ transformStyle: "preserve-3d" }}
            aria-label="Balik kartu Rapor Hijau 3D"
            className="relative h-full w-full cursor-pointer text-left focus:outline-none"
          >
            {/* FRONT FACE: 1.450 Poin Hijau • SMAN 1 Bantul • #1 */}
            <div
              style={{ backfaceVisibility: "hidden" }}
              className="absolute inset-0 flex flex-col justify-between rounded-2xl border border-emerald-200/90 bg-white/95 p-3.5 shadow-[0_20px_40px_-10px_rgba(6,78,59,0.22)] backdrop-blur-md"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-2xl font-extrabold leading-none tracking-tight text-zinc-900 tabular-metrics">
                    1.450
                  </p>
                  <p className="mt-1 text-xs font-bold text-emerald-800">
                    Poin Hijau
                  </p>
                </div>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 shadow-xs">
                  <Trophy className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>

              <div className="flex items-center justify-center rounded-full bg-emerald-100/90 px-2.5 py-1 text-[10px] font-bold text-emerald-900">
                <span>Peringkat Se-DIY • #1</span>
              </div>
            </div>

            {/* BACK FACE: Dampak Karbon & Simulasi 3R (100% Non-Cash) */}
            <div
              style={{
                backfaceVisibility: "hidden",
                transform: "rotateY(180deg)",
              }}
              className="absolute inset-0 flex flex-col justify-between rounded-2xl border border-emerald-500/50 bg-[#0F5132] p-3.5 text-white shadow-[0_20px_40px_-10px_rgba(6,78,59,0.3)]"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 font-mono text-[9.5px] font-bold tracking-wider text-emerald-200 uppercase">
                  <Award className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  Dampak &amp; Simulasi 3R
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[10px]">
                <div className="rounded-lg bg-white/10 px-2 py-1.5">
                  <p className="font-bold text-white tabular-metrics">1.240 kg</p>
                  <p className="text-[9px] text-emerald-100">Dialihkan</p>
                </div>
                <div className="rounded-lg bg-white/10 px-2 py-1.5">
                  <p className="font-bold text-amber-300 tabular-metrics">
                    -312 kg
                  </p>
                  <p className="text-[9px] text-emerald-100">Reduksi CO₂</p>
                </div>
              </div>
            </div>
          </motion.button>
        </div>
      </div>
    </div>
  );
}

function ViewportLazyDiorama3D({
  reducedMotion,
}: {
  reducedMotion: boolean;
}) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const shouldLoad = useInView(triggerRef, { once: true, margin: "250px" });

  return (
    <div ref={triggerRef} className="mx-auto w-full max-w-[480px]">
      {shouldLoad ? (
        <GalleryDiorama3D reducedMotion={reducedMotion} />
      ) : (
        <div className="h-[340px] w-full animate-pulse rounded-3xl bg-emerald-50/55" />
      )}
    </div>
  );
}

const FEATURES: FeatureSpec[] = [
  {
    id: "fitur-scan",
    stepNumber: "01",
    badge: "01 • AI VISION & 3R",
    badgeClass: "bg-[#0F5132] text-white",
    nodeClass:
      "border-emerald-500 bg-white text-emerald-700 shadow-[0_0_0_5px_rgba(16,185,129,0.14)]",
    title: "Pilah Sampah & Klasifikasi 3R dalam Sekejap",
    bullets: [
      "Pindai multi-objek secara real-time lewat kamera atau unggah foto",
      "Deteksi material & noda kontaminasi ke kategori Reduce, Reuse, Recycle",
      "Saring ide karya otomatis sesuai alat yang tersedia di rumah",
    ],
    ctaLabel: "Coba Scan AI",
    ctaHref: "/scan",
    visualPosition: "right",
    renderVisual: (reducedMotion) => (
      <ScanPhoneFlip3D reducedMotion={reducedMotion} />
    ),
  },
  {
    id: "fitur-studio",
    stepNumber: "02",
    badge: "02 • STUDIO PERAKITAN 3D",
    badgeClass: "bg-amber-600 text-white",
    nodeClass:
      "border-amber-500 bg-white text-amber-700 shadow-[0_0_0_5px_rgba(245,158,11,0.14)]",
    title: "Simulasi Rakit Karya Daur Ulang Interaktif 3D",
    bullets: [
      "Panduan perakitan langkah demi langkah dengan tampilan Exploded View 360°",
      "Proyeksi garis potong presisi & panduan suara asisten Riva AI",
      "Ubah botol PET, kardus, dan kaleng bekas menjadi produk bernilai guna",
    ],
    ctaLabel: "Buka Studio 3D",
    ctaHref: "/studio",
    visualPosition: "left",
    renderVisual: (reducedMotion) => (
      <StudioAssemblyMockup3D reducedMotion={reducedMotion} />
    ),
  },
  {
    id: "fitur-pameran",
    stepNumber: "03",
    badge: "03 • GALERI PAMERAN KARYA",
    badgeClass: "bg-[#0F5132] text-white",
    nodeClass:
      "border-emerald-500 bg-white text-emerald-700 shadow-[0_0_0_5px_rgba(16,185,129,0.14)]",
    title: "Pamerkan Kreasi & Inspirasi Daur Ulang Se-DIY",
    bullets: [
      "Panggung pameran virtual 3D untuk publikasi karya warga dan sekolah",
      "Saling apresiasi kreasi ramah lingkungan dan klaim bonus Poin Hijau",
      "Katalog inspirasi daur ulang berbasis bahan bekas yang mudah ditiru",
    ],
    ctaLabel: "Jelajahi Pameran",
    ctaHref: "/pameran",
    visualPosition: "right",
    renderVisual: (reducedMotion) => (
      <ViewportLazyDiorama3D reducedMotion={reducedMotion} />
    ),
  },
  {
    id: "fitur-peta",
    stepNumber: "04",
    badge: "04 • PETA & ROUTING SE-DIY",
    badgeClass: "bg-amber-600 text-white",
    nodeClass:
      "border-amber-500 bg-white text-amber-700 shadow-[0_0_0_5px_rgba(245,158,11,0.14)]",
    title: "Rute Setoran Cerdas ke Bank Sampah & TPS3R",
    bullets: [
      "Pemetaan fasilitas pengelolaan sampah di 5 kabupaten/kota se-DIY",
      "Smart Fallback Routing otomatis mengalihkan rute saat lokasi penuh",
      "Validasi kapasitas harian kolaboratif antara Pengelola dan Warga",
    ],
    ctaLabel: "Buka Peta Se-DIY",
    ctaHref: "/peta",
    visualPosition: "left",
    renderVisual: (reducedMotion) => (
      <GeoMapPinDrop3D reducedMotion={reducedMotion} />
    ),
  },
  {
    id: "fitur-dashboard",
    stepNumber: "05",
    badge: "05 • RAPOR HIJAU & SIMULASI",
    badgeClass: "bg-[#0F5132] text-white",
    nodeClass:
      "border-emerald-500 bg-white text-emerald-700 shadow-[0_0_0_5px_rgba(16,185,129,0.14)]",
    title: "Pantau Dampak Karbon & Peringkat Kontribusi",
    bullets: [
      "Kalkulasi real-time sampah terselamatkan (kg) dan reduksi emisi CO₂",
      "Papan peringkat aktif antar sekolah, kelas, dan wilayah warga se-DIY",
      "Dilengkapi simulasi interaktif latihan pilah sampah ke 3 tong 3R",
    ],
    ctaLabel: "Lihat Dashboard",
    ctaHref: "/dashboard",
    visualPosition: "right",
    renderVisual: (reducedMotion) => (
      <GreenReportFlip3D reducedMotion={reducedMotion} />
    ),
  },
];

function FeatureZigZagRow({
  feature,
  reducedMotion,
}: {
  feature: FeatureSpec;
  reducedMotion: boolean;
}) {
  const isVisualLeft = feature.visualPosition === "left";

  const textBlock = (
    <motion.div
      initial={reducedMotion ? undefined : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "min-w-0",
        isVisualLeft ? "lg:order-2 lg:pl-14" : "lg:order-1 lg:pr-14"
      )}
    >
      <span
        className={cn(
          "inline-flex items-center rounded-full px-3 py-1 font-mono text-[10px] font-bold tracking-wider uppercase shadow-xs",
          feature.badgeClass
        )}
      >
        {feature.badge}
      </span>

      <h3 className="mt-4 text-2xl font-extrabold tracking-tight leading-[1.14] text-zinc-900 sm:text-3xl lg:text-[34px]">
        {feature.title}
      </h3>

      <ul className="mt-5 space-y-2.5">
        {feature.bullets.map((bullet) => (
          <li
            key={bullet}
            className="flex items-start gap-2.5 text-sm leading-relaxed text-zinc-600 sm:text-[15px]"
          >
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <span>{bullet}</span>
          </li>
        ))}
      </ul>

      <div className="mt-6">
        <Link
          href={feature.ctaHref}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0F5132] px-6 text-sm font-semibold text-white shadow-md shadow-emerald-950/15 transition-all hover:bg-[#146C43] active:scale-[0.98]"
        >
          <span>{feature.ctaLabel}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </motion.div>
  );

  const visualBlock = (
    <div
      className={cn(
        "min-w-0",
        isVisualLeft ? "lg:order-1 lg:pr-14" : "lg:order-2 lg:pl-14"
      )}
    >
      {feature.renderVisual(reducedMotion)}
    </div>
  );

  return (
    <article
      id={feature.id}
      className="relative grid scroll-mt-28 grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-0"
    >
      {/* Desktop Vertical Progress Spine Node */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-1/2 left-1/2 z-10 hidden h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 font-mono text-[10.5px] font-extrabold tabular-metrics lg:flex",
          feature.nodeClass
        )}
      >
        {feature.stepNumber}
      </div>

      {textBlock}
      {visualBlock}
    </article>
  );
}

/**
 * 5 Zig-Zag Deep-Dive Feature Sections with Unique Interactive 3D Hardware & Diorama Animations
 * connected by the central scroll-progress spine (01–05).
 */
export function FeatureDeepDiveSection() {
  const reducedMotion = Boolean(useReducedMotion());
  const containerRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 65%", "end 75%"],
  });

  const spineScaleY: MotionValue<number> = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <section
      aria-label="Detail Lima Fitur Utama DAURIVA"
      className="relative overflow-x-clip border-t border-emerald-200/70 bg-[#F8FBF9]"
      style={{
        backgroundImage:
          "linear-gradient(to right, rgba(15,23,42,0.038) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.038) 1px, transparent 1px)",
        backgroundSize: "28px 28px",
      }}
    >
      <div
        ref={containerRef}
        className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-28"
      >
        {/* Centered Desktop Gradient Vertical Progress Spine (01–05) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-14 bottom-14 left-1/2 hidden w-0.5 -translate-x-1/2 rounded-full bg-emerald-100 lg:block"
        >
          <motion.div
            style={reducedMotion ? undefined : { scaleY: spineScaleY }}
            className="h-full w-full origin-top rounded-full bg-gradient-to-b from-emerald-500 via-teal-500 to-amber-500"
          />
        </div>

        <div className="space-y-24 lg:space-y-32">
          {FEATURES.map((feature) => (
            <FeatureZigZagRow
              key={feature.id}
              feature={feature}
              reducedMotion={reducedMotion}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
