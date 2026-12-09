"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

type SplashPhase = "standby" | "awake" | "exiting" | "done";

// Module-level flag resets on every full browser refresh (`F5`) so the intro
// replays reliably for jury demos, while staying skipped on SPA route switches.
let hasPlayedThisPageLoad = false;

export function SplashIntro() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [phase, setPhase] = useState<SplashPhase>(() =>
    hasPlayedThisPageLoad ? "done" : "standby"
  );

  const handleSkip = useCallback(() => {
    setPhase((prev) => (prev === "done" || prev === "exiting" ? prev : "exiting"));
  }, []);

  useEffect(() => {
    if (!isHome || hasPlayedThisPageLoad) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const immediateTimer = window.setTimeout(() => {
        hasPlayedThisPageLoad = true;
        setPhase("done");
      }, 0);
      return () => window.clearTimeout(immediateTimer);
    }

    const wakeTimer = window.setTimeout(() => {
      setPhase((prev) => (prev === "standby" ? "awake" : prev));
    }, 420);

    const exitTimer = window.setTimeout(() => {
      setPhase((prev) => (prev === "standby" || prev === "awake" ? "exiting" : prev));
    }, 1600);

    return () => {
      window.clearTimeout(wakeTimer);
      window.clearTimeout(exitTimer);
    };
  }, [isHome]);

  useEffect(() => {
    if (!isHome || phase !== "exiting") return;
    const finishTimer = window.setTimeout(() => {
      hasPlayedThisPageLoad = true;
      setPhase("done");
    }, 520);
    return () => window.clearTimeout(finishTimer);
  }, [isHome, phase]);

  useEffect(() => {
    if (!isHome || phase === "done") return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleSkip();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isHome, phase, handleSkip]);

  if (!isHome || phase === "done") {
    return null;
  }

  const isAwake = phase === "awake" || phase === "exiting";
  const isExiting = phase === "exiting";

  return (
    <motion.div
      role="dialog"
      aria-label="Pembuka DAURIVA"
      initial={{ opacity: 1, scale: 1 }}
      animate={{
        opacity: isExiting ? 0 : 1,
        scale: isExiting ? 1.08 : 1,
      }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#064E3B] via-[#065F46] to-[#047857] select-none"
    >
      {/* Soft Radial Mint Glow Behind Bubble */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 44%, rgba(52, 211, 153, 0.24) 0%, rgba(52, 211, 153, 0.06) 44%, transparent 72%)",
        }}
      />

      {/* Sleek Frosted Glass Top-Right Skip Control */}
      <button
        type="button"
        onClick={handleSkip}
        className="absolute top-5 right-5 z-20 cursor-pointer rounded-full border border-white/25 bg-white/10 px-5 py-2 text-sm font-medium text-white backdrop-blur-md transition-colors hover:bg-white/20 focus:outline-none sm:top-7 sm:right-7"
      >
        Lewati
      </button>

      {/* Center Stage: Crystal Glass Bubble Dome + 3D Wake-Up Robot + White Scan Laser */}
      <div className="relative z-10 flex flex-col items-center px-4 text-center">
        <div className="relative flex h-52 w-52 items-center justify-center sm:h-56 sm:w-56">
          {/* Two Concentric Glowing White Radar Rings */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute h-48 w-48 rounded-full border border-white/35 animate-ping [animation-duration:2.6s]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute h-56 w-56 rounded-full border border-white/25 animate-ping [animation-duration:3.2s] [animation-delay:0.55s]"
          />

          {/* Spherical Crystal Glass Bubble Container */}
          <div className="relative flex h-44 w-44 items-center justify-center overflow-hidden rounded-full border border-white/35 bg-gradient-to-br from-white/20 via-white/5 to-emerald-950/30 shadow-[inset_0_14px_30px_rgba(255,255,255,0.28),0_20px_50px_rgba(0,0,0,0.25)] backdrop-blur-[2px] sm:h-48 sm:w-48">
            {/* Soft Ambient Depth Shadow Inside Bubble Bottom */}
            <motion.div
              aria-hidden="true"
              animate={{
                scale: isAwake ? 0.88 : 1.04,
                opacity: isAwake ? 0.35 : 0.5,
              }}
              transition={{ type: "spring", stiffness: 200, damping: 20 }}
              className="pointer-events-none absolute bottom-4 h-3.5 w-20 rounded-full bg-emerald-950/60 blur-sm"
            />

            {/* Floating 3D Wake-Up Robot Sprite Stack Inside Glass Bubble */}
            <motion.div
              animate={{ y: isAwake ? -3 : 6 }}
              transition={{ type: "spring", stiffness: 210, damping: 16 }}
              className="relative z-10 h-32 w-32 sm:h-36 sm:w-36"
            >
              <Image
                src="/images/mascot-wakeup-off.png"
                alt="Robot DAURIVA mode standby"
                width={512}
                height={512}
                priority
                unoptimized
                draggable={false}
                className="h-full w-full object-contain"
              />

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: isAwake ? 1 : 0 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="absolute inset-0"
              >
                <Image
                  src="/images/mascot-wakeup-on.png"
                  alt="Robot DAURIVA mode aktif dengan visor AR"
                  width={512}
                  height={512}
                  priority
                  unoptimized
                  draggable={false}
                  className="h-full w-full object-contain drop-shadow-[0_12px_22px_rgba(255,255,255,0.22)]"
                />
              </motion.div>

              {/* Brief White Visor Ignition Flash */}
              {isAwake && (
                <motion.div
                  aria-hidden="true"
                  initial={{ scaleX: 0, opacity: 0 }}
                  animate={{ scaleX: [0, 1.12, 0], opacity: [0, 0.95, 0] }}
                  transition={{ duration: 0.42, ease: "easeInOut" }}
                  className="pointer-events-none absolute top-[37%] left-[20%] h-1.5 w-[60%] rounded-full bg-white shadow-[0_0_24px_6px_rgba(255,255,255,0.95)]"
                />
              )}
            </motion.div>

            {/* Luminous White Laser Scan Sweep Inside Bubble */}
            <motion.div
              aria-hidden="true"
              animate={{ top: ["12%", "86%", "12%"] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
              className="pointer-events-none absolute inset-x-0 z-20"
            >
              <div className="h-10 -translate-y-full bg-gradient-to-t from-white/35 via-white/10 to-transparent" />
              <div className="h-[2px] w-full bg-white shadow-[0_0_18px_4px_rgba(255,255,255,0.95)]" />
            </motion.div>

            {/* Crystal Glass Specular Crescent Highlight Overlay */}
            <svg
              viewBox="0 0 200 200"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-30 h-full w-full"
            >
              <circle
                cx="100"
                cy="100"
                r="98"
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity="0.35"
                strokeWidth="1.5"
              />
              <path
                d="M 30 78 C 36 42, 66 20, 102 16 C 72 26, 48 50, 36 82 Z"
                fill="#FFFFFF"
                fillOpacity="0.45"
              />
              <ellipse
                cx="64"
                cy="42"
                rx="13"
                ry="5.5"
                transform="rotate(-34 64 42)"
                fill="#FFFFFF"
                fillOpacity="0.35"
              />
            </svg>
          </div>
        </div>

        {/* Brand Wordmark & Subtitle */}
        <motion.div
          initial={{ opacity: 0.55, y: 6 }}
          animate={{
            opacity: isAwake ? 1 : 0.78,
            y: isAwake ? 0 : 4,
          }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="mt-4 space-y-1.5"
        >
          <p className="text-3xl font-extrabold tracking-[-0.04em] text-white sm:text-4xl">
            DAUR<span className="text-emerald-300">IVA</span>
          </p>
          <p className="text-xs font-medium text-emerald-100/85 sm:text-sm">
            Ekosistem Pemilah Sampah AI • Bantul &amp; DIY
          </p>
        </motion.div>

        {/* White Indicator Dots + Luminous White Progress Bar + Dynamic Status */}
        <div className="mt-5 flex flex-col items-center gap-2.5">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {[0, 1, 2].map((idx) => (
              <motion.span
                key={idx}
                animate={{
                  scale: isAwake ? [1, 1.35, 1] : [0.85, 1.05, 0.85],
                  opacity: isAwake ? [0.6, 1, 0.6] : [0.4, 0.7, 0.4],
                }}
                transition={{
                  duration: 0.9,
                  repeat: Infinity,
                  delay: idx * 0.16,
                  ease: "easeInOut",
                }}
                className={cn(
                  "h-2 w-2 rounded-full shadow-[0_0_10px_rgba(255,255,255,0.85)]",
                  isAwake ? "bg-white" : "bg-white/75"
                )}
              />
            ))}
          </div>

          <div className="h-1.5 w-48 overflow-hidden rounded-full bg-white/20 backdrop-blur-xs">
            <motion.div
              initial={{ width: "18%" }}
              animate={{ width: isAwake ? "100%" : "36%" }}
              transition={{
                duration: isAwake ? 0.95 : 0.4,
                ease: "easeOut",
              }}
              className="h-full rounded-full bg-gradient-to-r from-white/90 via-white to-emerald-100 shadow-[0_0_14px_rgba(255,255,255,0.8)]"
            />
          </div>

          <p className="font-mono text-[10px] font-semibold tracking-[0.14em] text-white/85 uppercase">
            {isAwake ? "SIAP MEMINDAI" : "MEMUAT RADAR PEMILAH..."}
          </p>
        </div>
      </div>
    </motion.div>
  );
}
