"use client";

import { useState } from "react";
import Image from "next/image";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "framer-motion";
import { ArrowDown } from "lucide-react";
import { scrollToSection } from "@/components/landing/LenisSmoothScroll";
import { cn } from "@/lib/utils";

interface EcoModulePodSpec {
  id: string;
  targetId: string;
  label: string;
  imageSrc: string;
  imageAlt: string;
  tooltip: string;
  dotClass: string;
  floatDuration: number;
  floatDelay: number;
  coneLeft: number;
  coneRight: number;
  tracePath: string;
}

const ECO_MODULE_PODS: EcoModulePodSpec[] = [
  {
    id: "scan",
    targetId: "fitur-scan",
    label: "Scan AI",
    imageSrc: "/images/pod-scan-ai.png",
    imageAlt: "Pod 3D Scan AI memindai botol plastik PET dengan klasifikasi 3R",
    tooltip: "Pindai multi-objek AI, klasifikasi 3R & saring ide sesuai alat.",
    dotClass: "bg-emerald-500",
    floatDuration: 2.6,
    floatDelay: 0,
    coneLeft: 50,
    coneRight: 185,
    tracePath: "M 935 222 L 818 286 L 178 286 L 112 338 L 112 405",
  },
  {
    id: "studio",
    targetId: "fitur-studio",
    label: "Daur 3D",
    imageSrc: "/images/studio-olah-pet-pot.png",
    imageAlt: "Pod 3D Studio Daur 3D menampilkan pot hidroponik daur ulang botol PET",
    tooltip: "Simulasi rakit karya 3D interaktif, Exploded View & Riva AI.",
    dotClass: "bg-emerald-500",
    floatDuration: 3.0,
    floatDelay: 0.35,
    coneLeft: 274,
    coneRight: 404,
    tracePath: "M 935 222 L 842 304 L 392 304 L 336 346 L 336 405",
  },
  {
    id: "pameran",
    targetId: "fitur-pameran",
    label: "Pameran",
    imageSrc: "/images/pod-pameran-3d.png",
    imageAlt: "Pod 3D Pameran vitrin kaca menampilkan karya daur ulang warga dan sekolah",
    tooltip: "Panggung virtual 3D kreasi daur ulang warga & sekolah se-DIY.",
    dotClass: "bg-emerald-500",
    floatDuration: 2.8,
    floatDelay: 0.7,
    coneLeft: 496,
    coneRight: 626,
    tracePath: "M 935 222 L 866 322 L 608 322 L 560 356 L 560 405",
  },
  {
    id: "peta",
    targetId: "fitur-peta",
    label: "Peta",
    imageSrc: "/images/pod-geo-map.png",
    imageAlt: "Pod 3D Peta rute Bank Sampah dan TPS3R se-DIY dengan pin kuning amber",
    tooltip: "Rute cerdas Bank Sampah & TPS3R di 5 wilayah se-DIY.",
    dotClass: "bg-amber-500",
    floatDuration: 3.2,
    floatDelay: 0.2,
    coneLeft: 718,
    coneRight: 848,
    tracePath: "M 935 222 L 886 318 L 784 366 L 784 405",
  },
  {
    id: "dashboard",
    targetId: "fitur-dashboard",
    label: "Dashboard",
    imageSrc: "/images/pod-rapor-hijau.png",
    imageAlt: "Pod 3D Dashboard dampak karbon, peringkat se-DIY & simulasi pilah 3R",
    tooltip: "Pantau dampak CO₂, peringkat se-DIY & simulasi pilah 3R.",
    dotClass: "bg-emerald-500",
    floatDuration: 2.7,
    floatDelay: 0.55,
    coneLeft: 940,
    coneRight: 1070,
    tracePath: "M 935 222 L 976 306 L 1008 342 L 1008 405",
  },
];

export function EcoIslandsHubSection() {
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const activePod =
    ECO_MODULE_PODS.find((pod) => pod.id === hoveredId) ?? null;

  const laserPoints = activePod
    ? `908,108 ${activePod.coneLeft},415 ${activePod.coneRight},415`
    : "908,108 82,415 588,415";

  return (
    <section
      id="hub-ekosistem"
      aria-label="Satu ekosistem, lima jalur pengalihan sampah"
      style={{
        background:
          "linear-gradient(180deg, #0E9F6E 0%, #22C58B 28%, #6EE7B7 58%, #D1FAE5 82%, #F7FDF9 94%, #FFFFFF 100%)",
      }}
      className="relative overflow-hidden py-16 sm:py-20 lg:py-24"
    >
      {/* Soft Top-Right Radial Sheen Behind Robot Commander (Zero Grid Lines) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 82% 18%, rgba(255, 255, 255, 0.34) 0%, rgba(167, 243, 208, 0.16) 38%, transparent 66%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        <div className="relative">
          {/* DESKTOP SVG CIRCUIT TRACES & VOLUMETRIC EMERALD LASER BEAM */}
          <svg
            viewBox="0 0 1120 540"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 hidden h-full w-full lg:block"
          >
            <defs>
              <linearGradient
                id="hub-visor-cone"
                x1="88%"
                y1="15%"
                x2="28%"
                y2="90%"
              >
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.50" />
                <stop offset="45%" stopColor="#ECFDF5" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#A7F3D0" stopOpacity="0.02" />
              </linearGradient>
              <filter id="hub-cone-blur" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
            </defs>

            {/* Isometric Circuit Traces From Robot Pad -> All 5 Module Pedestals */}
            {ECO_MODULE_PODS.map((pod) => {
              const isHighlighted = hoveredId === pod.id;
              return (
                <g key={pod.id}>
                  <path
                    d={pod.tracePath}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeOpacity={isHighlighted ? 0.95 : 0.42}
                    strokeWidth={isHighlighted ? 3 : 2}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    style={{ transition: "all 200ms ease" }}
                  />
                  {!shouldReduceMotion && (
                    <motion.path
                      d={pod.tracePath}
                      fill="none"
                      stroke="#ECFDF5"
                      strokeOpacity={isHighlighted ? 1 : 0.72}
                      strokeWidth={isHighlighted ? 2.5 : 1.75}
                      strokeDasharray="10 28"
                      strokeLinecap="round"
                      animate={{ strokeDashoffset: [0, -76] }}
                      transition={{
                        duration: isHighlighted ? 1.2 : 2.6,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                    />
                  )}
                </g>
              );
            })}

            {/* Volumetric Neon-Emerald Visor Laser Cone Targeting Hovered Pod */}
            <motion.polygon
              points={laserPoints}
              animate={{
                points: laserPoints,
                opacity: activePod ? 0.92 : 0.48,
              }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              fill="url(#hub-visor-cone)"
              filter="url(#hub-cone-blur)"
            />
          </svg>

          {/* TOP ROW: Glass Headline Card Left + 3/4 Robot Commander Right */}
          <div className="relative z-20 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            {/* Top-Left Frosted Glass Headline Card */}
            <div className="max-w-lg rounded-2xl border border-white/85 bg-white/95 px-6 py-5 shadow-[0_24px_48px_-14px_rgba(6,78,59,0.24)] backdrop-blur-xl sm:px-8 sm:py-6">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/90 px-3 py-1 font-mono text-[10px] font-bold tracking-wider text-emerald-800 uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>Hub Ekosistem • 05 Modul</span>
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight leading-[1.15] text-zinc-900 sm:text-3xl lg:text-[34px]">
                Satu ekosistem, lima jalur pengalihan sampah.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                Sentuh salah satu pod 3D untuk melompat ke detail fiturnya, atau
                terus gulir ke bawah.
              </p>
            </div>

            {/* Top-Right 3D Isometric Robot Commander */}
            <div className="relative flex flex-col items-center self-center lg:mr-8 lg:self-start">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-4 rounded-full bg-white/35 blur-2xl"
              />
              <motion.div
                animate={shouldReduceMotion ? undefined : { y: [0, -5, 0] }}
                transition={
                  shouldReduceMotion
                    ? undefined
                    : { duration: 4.6, repeat: Infinity, ease: "easeInOut" }
                }
                className="relative h-44 w-44 sm:h-52 sm:w-52 lg:h-56 lg:w-56"
              >
                <Image
                  src="/images/hub-robot-commander.png"
                  alt="Robot Komandan DAURIVA memindai 5 pod modul ekosistem"
                  width={512}
                  height={512}
                  loading="lazy"
                  decoding="async"
                  sizes="(max-width: 640px) 176px, (max-width: 1024px) 208px, 224px"
                  draggable={false}
                  className="h-full w-full select-none object-contain drop-shadow-[0_22px_34px_rgba(6,78,59,0.28)]"
                />
              </motion.div>
              <div className="-mt-1 inline-flex items-center gap-1.5 rounded-full border border-emerald-200/90 bg-white/95 px-3 py-1 font-mono text-[9.5px] font-bold tracking-wider text-emerald-800 uppercase shadow-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Radar AR • 5 Modul Aktif</span>
              </div>
            </div>
          </div>

          {/* BOTTOM ROW: 5 Interactive 3D Isometric Module Pedestals */}
          <div className="relative z-20 mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:mt-16 lg:grid-cols-5 lg:gap-5">
            {ECO_MODULE_PODS.map((pod) => {
              const isHovered = hoveredId === pod.id;
              const floatTransition = isHovered
                ? { type: "spring" as const, stiffness: 260, damping: 18 }
                : {
                    duration: pod.floatDuration,
                    delay: pod.floatDelay,
                    repeat: Infinity,
                    ease: "easeInOut" as const,
                  };

              return (
                <motion.button
                  key={pod.id}
                  type="button"
                  aria-label={`Buka fitur ${pod.label}`}
                  onMouseEnter={() => setHoveredId(pod.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setHoveredId(pod.id)}
                  onBlur={() => setHoveredId(null)}
                  onClick={() => scrollToSection(pod.targetId)}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                  className="group relative flex cursor-pointer flex-col items-center focus:outline-none"
                >
                  {/* Floating Glass 1-Sentence Preview Tooltip */}
                  <AnimatePresence>
                    {isHovered && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.95 }}
                        transition={{ duration: 0.16, ease: "easeOut" }}
                        className="pointer-events-none absolute -top-14 left-1/2 z-30 hidden w-48 -translate-x-1/2 rounded-xl border border-emerald-200/90 bg-white/95 px-3 py-2 text-center text-[11px] font-medium leading-snug text-zinc-700 shadow-lg backdrop-blur-md lg:block"
                      >
                        {pod.tooltip}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* 3D Isometric Pedestal Diorama */}
                  <motion.div
                    animate={
                      shouldReduceMotion
                        ? undefined
                        : {
                            y: isHovered ? -18 : [4, -14, 4],
                            scale: isHovered ? 1.06 : 1,
                          }
                    }
                    transition={floatTransition}
                    className={cn(
                      "relative flex aspect-square w-full max-w-[180px] items-center justify-center sm:max-w-[196px]",
                      pod.id === "studio" && "p-3"
                    )}
                  >
                    <Image
                      src={pod.imageSrc}
                      alt={pod.imageAlt}
                      width={512}
                      height={512}
                      loading="lazy"
                      decoding="async"
                      sizes="(max-width: 640px) 180px, 196px"
                      draggable={false}
                      className={cn(
                        "h-full w-full select-none transition-all duration-200",
                        pod.id === "studio"
                          ? "rounded-3xl border-[3px] border-white/90 object-cover shadow-[0_18px_30px_rgba(6,78,59,0.24)]"
                          : "object-contain",
                        isHovered
                          ? "drop-shadow-[0_22px_30px_rgba(16,185,129,0.22)]"
                          : "drop-shadow-[0_14px_20px_rgba(15,23,42,0.08)]"
                      )}
                    />
                  </motion.div>

                  <motion.div
                    aria-hidden="true"
                    animate={
                      shouldReduceMotion
                        ? undefined
                        : {
                            scale: isHovered ? 0.76 : [1, 0.78, 1],
                            opacity: isHovered ? 0.22 : [0.36, 0.14, 0.36],
                          }
                    }
                    transition={floatTransition}
                    className="-mt-2 mb-2 h-3 w-24 rounded-full bg-emerald-950/20 blur-[5px]"
                  />

                  {/* Clean White Capsule Label Pill Below Pedestal */}
                  <div
                    className={cn(
                      "mt-1 inline-flex items-center gap-2 rounded-full border bg-white/95 px-4 py-1.5 text-xs font-bold text-zinc-900 shadow-[0_10px_24px_-8px_rgba(15,23,42,0.14)] backdrop-blur-md transition-colors duration-150",
                      isHovered
                        ? "border-emerald-300 bg-emerald-50/90 text-emerald-950"
                        : "border-zinc-200/90"
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn("h-2 w-2 rounded-full", pod.dotClass)}
                    />
                    <span>{pod.label}</span>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Bottom Smooth Scroll Cue */}
        <div className="mt-12 flex justify-center">
          <button
            type="button"
            onClick={() => scrollToSection("fitur-scan")}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-emerald-200/90 bg-white/95 px-5 py-2 font-mono text-[11px] font-bold tracking-wider text-emerald-800 uppercase shadow-sm transition-all duration-150 hover:border-emerald-300 hover:bg-emerald-50 active:scale-[0.98]"
          >
            <span>Gulir ke Detail 5 Modul</span>
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
