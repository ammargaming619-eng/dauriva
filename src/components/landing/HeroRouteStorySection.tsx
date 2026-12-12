"use client";

import {
  useId,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Image from "next/image";
import Link from "next/link";
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  MapPin,
  Recycle,
} from "lucide-react";
import { cn } from "@/lib/utils";

type RouteKey = "studio" | "mitra" | "residu";

interface TopAuditCardSpec {
  id: RouteKey;
  title: string;
  pointsLabel: string;
  subtitleLabel: string;
  bottomTintClass: string;
  activeRingClass: string;
  pillContainerClass: string;
  pointsBadgeClass: string;
}

interface MapPinSpec {
  id: RouteKey;
  href: string;
  pinVariant: "emerald" | "amber" | "crimson";
  title: string;
  meta: string;
  positionClass: string;
  plaqueOffsetClass: string;
  hoverBorderClass: string;
  activeRingClass: string;
  isBlocked?: boolean;
}

const TOP_AUDIT_CARDS: TopAuditCardSpec[] = [
  {
    id: "studio",
    title: "Anorganik Utuh • Olah Dulu",
    pointsLabel: "+40 Poin",
    subtitleLabel: "Studio 3D",
    bottomTintClass: "bg-emerald-400/35",
    activeRingClass: "ring-2 ring-emerald-400/50 border-emerald-300/90",
    pillContainerClass: "bg-[#0F5132] text-white",
    pointsBadgeClass: "font-bold text-white",
  },
  {
    id: "mitra",
    title: "Organik & Anorganik Sisa",
    pointsLabel: "+30 Poin",
    subtitleLabel: "Mitra & Bank Sampah",
    bottomTintClass: "bg-amber-400/35",
    activeRingClass: "ring-2 ring-amber-400/50 border-amber-300/90",
    pillContainerClass:
      "border border-amber-300/80 bg-amber-100/85 text-amber-950",
    pointsBadgeClass:
      "rounded-full bg-gradient-to-r from-amber-600 to-amber-500 px-2 py-0.5 font-bold text-white shadow-xs",
  },
  {
    id: "residu",
    title: "Residu Terkontaminasi",
    pointsLabel: "0 Poin",
    subtitleLabel: "Blokir TPA",
    bottomTintClass: "bg-rose-400/35",
    activeRingClass: "ring-2 ring-rose-400/50 border-rose-300/90",
    pillContainerClass: "bg-rose-600/90 text-white",
    pointsBadgeClass: "font-bold text-white",
  },
];

const BANTUL_MAP_PINS: MapPinSpec[] = [
  {
    id: "studio",
    href: "/peta?target=tps3r-panggungharjo",
    pinVariant: "emerald",
    title: "Mitra Kompos Sewon",
    meta: "• Kuota 82%",
    positionClass: "left-[32.5%] top-[70.5%]",
    plaqueOffsetClass: "left-7 -top-12",
    hoverBorderClass:
      "hover:border-emerald-400 hover:shadow-[0_16px_32px_-8px_rgba(16,185,129,0.32)]",
    activeRingClass:
      "border-emerald-400 ring-2 ring-emerald-400/35 shadow-[0_16px_32px_-8px_rgba(16,185,129,0.32)]",
  },
  {
    id: "mitra",
    href: "/peta?target=bs-gemah-ripah",
    pinVariant: "amber",
    title: "Bank Sampah Gemah Ripah",
    meta: "• Kuota 74%",
    positionClass: "left-[50%] top-[82.5%]",
    plaqueOffsetClass: "left-7 -top-10",
    hoverBorderClass:
      "hover:border-amber-400 hover:shadow-[0_16px_32px_-8px_rgba(217,119,6,0.3)]",
    activeRingClass:
      "border-amber-400 ring-2 ring-amber-400/35 shadow-[0_16px_32px_-8px_rgba(217,119,6,0.3)]",
  },
  {
    id: "residu",
    href: "/peta",
    pinVariant: "crimson",
    title: "TPA Piyungan",
    meta: "• Dialihkan (Penuh)",
    positionClass: "left-[69.5%] top-[70.5%]",
    plaqueOffsetClass: "left-7 -top-12",
    hoverBorderClass:
      "hover:border-rose-400 hover:shadow-[0_16px_32px_-8px_rgba(220,38,38,0.3)]",
    activeRingClass:
      "border-rose-400 ring-2 ring-rose-400/35 shadow-[0_16px_32px_-8px_rgba(220,38,38,0.3)]",
    isBlocked: true,
  },
];

function ArCornerReticle({
  borderColorClass,
  dotColorClass,
}: {
  borderColorClass: string;
  dotColorClass: string;
}) {
  return (
    <span
      aria-hidden="true"
      className="relative flex h-8 w-8 shrink-0 items-center justify-center sm:h-9 sm:w-9"
    >
      <span
        className={cn(
          "absolute top-0 left-0 h-2.5 w-2.5 rounded-tl-xs border-t-2 border-l-2",
          borderColorClass
        )}
      />
      <span
        className={cn(
          "absolute top-0 right-0 h-2.5 w-2.5 rounded-tr-xs border-t-2 border-r-2",
          borderColorClass
        )}
      />
      <span
        className={cn(
          "absolute bottom-0 left-0 h-2.5 w-2.5 rounded-bl-xs border-b-2 border-l-2",
          borderColorClass
        )}
      />
      <span
        className={cn(
          "absolute right-0 bottom-0 h-2.5 w-2.5 rounded-br-xs border-r-2 border-b-2",
          borderColorClass
        )}
      />
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full shadow-[0_0_8px_currentColor]",
          dotColorClass
        )}
      />
    </span>
  );
}

function TopCardWasteIllustration({
  id,
  className = "h-14 w-14 lg:h-16 lg:w-16",
}: {
  id: RouteKey;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");

  if (id === "studio") {
    return (
      <svg
        viewBox="0 0 80 80"
        aria-hidden="true"
        className={cn(
          "drop-shadow-[0_8px_12px_rgba(6,78,59,0.16)]",
          className
        )}
      >
        <defs>
          <linearGradient id={`${uid}-pet`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#93C5FD" />
            <stop offset="32%" stopColor="#E0F2FE" />
            <stop offset="68%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
          <linearGradient id={`${uid}-cap`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
          <linearGradient id={`${uid}-shard`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6EE7B7" />
            <stop offset="50%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
        </defs>

        {/* Ground Contact Shadow */}
        <ellipse cx="38" cy="69" rx="22" ry="4.5" fill="#0F172A" fillOpacity="0.12" />

        {/* Glossy 3D Translucent Blue PET Bottle */}
        <g transform="rotate(-12 29 39)">
          {/* Cap & Neck Ring */}
          <rect
            x="22"
            y="8"
            width="14"
            height="7"
            rx="2.8"
            fill={`url(#${uid}-cap)`}
          />
          <rect x="20" y="14.5" width="18" height="2.8" rx="1.4" fill="#1E40AF" />

          {/* Main Bottle Silhouette */}
          <path
            d="M22 17.5 L36 17.5 L42 27.5 C43.5 30, 44 33, 44 37 L44 60 C44 64.5, 38.5 67.5, 29 67.5 C19.5 67.5, 14 64.5, 14 60 L14 37 C14 33, 14.5 30, 16 27.5 Z"
            fill={`url(#${uid}-pet)`}
            stroke="#38BDF8"
            strokeOpacity="0.55"
            strokeWidth="1"
          />

          {/* Molded Contour Ribs */}
          <path
            d="M15.5 37 Q 29 39.5 42.5 37"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.65"
            strokeWidth="1.2"
          />
          <path
            d="M15.5 46 Q 29 48.5 42.5 46"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.55"
            strokeWidth="1.2"
          />
          <path
            d="M15.5 55 Q 29 57.5 42.5 55"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />

          {/* Specular Left Studio Gloss Reflection */}
          <path
            d="M18.5 29 C17.5 36, 17.5 50, 18.5 59"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.88"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="34" cy="24" r="1.8" fill="#FFFFFF" fillOpacity="0.7" />
        </g>

        {/* Emerald Faceted PET Crystal Gem */}
        <g transform="translate(41, 36)">
          <polygon
            points="14,2 27,13 22,30 7,32 1,18"
            fill={`url(#${uid}-shard)`}
          />
          <polygon
            points="14,2 27,13 14,19 1,18"
            fill="#A7F3D0"
            fillOpacity="0.72"
          />
          <polygon
            points="14,19 27,13 22,30"
            fill="#059669"
            fillOpacity="0.82"
          />
          <polygon
            points="1,18 14,19 7,32"
            fill="#34D399"
            fillOpacity="0.7"
          />
          <path
            d="M14 2 L14 19 L22 30"
            fill="none"
            stroke="#ECFDF5"
            strokeOpacity="0.65"
            strokeWidth="1"
          />
        </g>

        {/* Subtle Clean Sparkle Accent */}
        <path
          d="M57 17 L58.6 21.4 L63 23 L58.6 24.6 L57 29 L55.4 24.6 L51 23 L55.4 21.4 Z"
          fill="#10B981"
          fillOpacity="0.85"
        />
      </svg>
    );
  }

  if (id === "mitra") {
    return (
      <svg
        viewBox="0 0 80 80"
        aria-hidden="true"
        className={cn(
          "drop-shadow-[0_8px_12px_rgba(120,53,15,0.16)]",
          className
        )}
      >
        <defs>
          <linearGradient id={`${uid}-leaf`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#16A34A" />
            <stop offset="55%" stopColor="#4ADE80" />
            <stop offset="100%" stopColor="#BBF7D0" />
          </linearGradient>
          <linearGradient id={`${uid}-boxLeft`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E6B98A" />
            <stop offset="100%" stopColor="#C1874E" />
          </linearGradient>
          <linearGradient id={`${uid}-boxRight`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#B87D44" />
            <stop offset="100%" stopColor="#8C5828" />
          </linearGradient>
        </defs>

        {/* Ground Contact Shadow */}
        <ellipse cx="42" cy="69" rx="24" ry="4.5" fill="#0F172A" fillOpacity="0.12" />

        {/* Fresh Sculpted 3D Organic Leaf (Matches Hero Dome Aesthetic) */}
        <g transform="translate(8, 12)">
          <path
            d="M4 33 C3 14, 17 4, 33 5 C31 23, 20 35, 4 33 Z"
            fill={`url(#${uid}-leaf)`}
          />
          <path
            d="M33 5 C24 14, 15 24, 2 36"
            fill="none"
            stroke="#ECFDF5"
            strokeOpacity="0.85"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M15 23 L13 15 M21 17 L19 10 M18 20 L25 21"
            fill="none"
            stroke="#DCFCE7"
            strokeOpacity="0.7"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </g>

        {/* 3D Isometric Kraft Cardboard Box With Studio Tape */}
        <g transform="translate(27, 29)">
          {/* Top Lid */}
          <polygon points="22,0 44,12 22,24 0,12" fill="#F6D5AE" />
          {/* Left Face */}
          <polygon points="0,12 22,24 22,40 0,28" fill={`url(#${uid}-boxLeft)`} />
          {/* Right Face */}
          <polygon points="22,24 44,12 44,28 22,40" fill={`url(#${uid}-boxRight)`} />
          {/* Top Rim Specular Edge */}
          <polyline
            points="0,12 22,24 44,12"
            fill="none"
            stroke="#FEF3C7"
            strokeOpacity="0.7"
            strokeWidth="1.2"
          />
          {/* Kraft Packing Tape Across Top & Front Flap */}
          <polygon
            points="15,3.8 29,11.5 23,14.8 9,7.1"
            fill="#FDE68A"
            fillOpacity="0.88"
          />
          <polygon
            points="10.5,17.7 16.5,21 16.5,27 10.5,23.7"
            fill="#FDE68A"
            fillOpacity="0.78"
          />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 80 80"
      aria-hidden="true"
      className={cn(
        "drop-shadow-[0_8px_12px_rgba(127,29,29,0.18)]",
        className
      )}
    >
      <defs>
        <radialGradient id={`${uid}-bag`} cx="35%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#52525B" />
          <stop offset="55%" stopColor="#27272A" />
          <stop offset="100%" stopColor="#111827" />
        </radialGradient>
        <linearGradient id={`${uid}-warn`} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="45%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#B91C1C" />
        </linearGradient>
      </defs>

      {/* Ground Contact Shadow */}
      <ellipse cx="40" cy="69" rx="23" ry="4.5" fill="#0F172A" fillOpacity="0.14" />

      {/* Sculpted 3D Residue Bag */}
      <path
        d="M27 14 C30 12, 37 12, 40 14 L37 22 L44 26 C51 32, 52 51, 47 61 C42 66, 23 66, 18 61 C13 51, 14 32, 21 26 L28 22 Z"
        fill={`url(#${uid}-bag)`}
      />
      {/* Glossy Left Studio Highlight on Bag */}
      <path
        d="M21 34 C19 41, 19 50, 22 56"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.24"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Gold Tie Collar */}
      <rect x="27" y="20.5" width="12" height="3.8" rx="1.9" fill="#FBBF24" />

      {/* Clean Minimal Residue Symbol */}
      <circle cx="32.5" cy="43" r="8" fill="#FACC15" fillOpacity="0.92" />
      <circle cx="32.5" cy="43" r="2.8" fill="#18181B" />

      {/* 3D Soft-Rounded Red Alert Shield */}
      <g transform="translate(38, 35)">
        <path
          d="M17 3.5 C18.2 1.4, 21.3 1.4, 22.5 3.5 L35.2 26 C36.3 28, 34.8 30.5, 32.5 30.5 L7 30.5 C4.7 30.5, 3.2 28, 4.3 26 Z"
          fill={`url(#${uid}-warn)`}
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <line
          x1="19.8"
          y1="11.5"
          x2="19.8"
          y2="19.8"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <circle cx="19.8" cy="24.8" r="1.65" fill="#FFFFFF" />
      </g>
    </svg>
  );
}

/**
 * Floating Left 3D Waste Object for Glassmorphic Top Category Cards (zero box frame).
 */
function CardPrimaryWasteIcon({
  id,
  className = "h-11 w-11 shrink-0 lg:h-12 lg:w-12",
}: {
  id: RouteKey;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");

  if (id === "studio") {
    return (
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className={cn(
          "drop-shadow-[0_10px_14px_rgba(6,78,59,0.2)]",
          className
        )}
      >
        <defs>
          <linearGradient id={`${uid}-pPet`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#93C5FD" />
            <stop offset="35%" stopColor="#E0F2FE" />
            <stop offset="70%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
          <linearGradient id={`${uid}-pCap`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
        </defs>
        <ellipse cx="32" cy="57" rx="14" ry="3.5" fill="#0F172A" fillOpacity="0.12" />
        <g transform="rotate(-10 32 31)">
          <rect x="26" y="6" width="12" height="6" rx="2.5" fill={`url(#${uid}-pCap)`} />
          <rect x="24" y="11.5" width="16" height="2.4" rx="1.2" fill="#1E40AF" />
          <path
            d="M26 14 L38 14 L43 22 C44.5 24.5, 45 27, 45 30 L45 50 C45 54, 40 56.5, 32 56.5 C24 56.5, 19 54, 19 50 L19 30 C19 27, 19.5 24.5, 21 22 Z"
            fill={`url(#${uid}-pPet)`}
            stroke="#38BDF8"
            strokeOpacity="0.5"
            strokeWidth="0.9"
          />
          <path d="M20.5 31 Q 32 33 43.5 31" fill="none" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1.1" />
          <path d="M20.5 39 Q 32 41 43.5 39" fill="none" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="1.1" />
          <path d="M20.5 47 Q 32 49 43.5 47" fill="none" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.1" />
          <path
            d="M23 23 C22 30, 22 42, 23 49"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.88"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </g>
      </svg>
    );
  }

  if (id === "mitra") {
    return (
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className={cn(
          "drop-shadow-[0_10px_14px_rgba(21,128,61,0.22)]",
          className
        )}
      >
        <defs>
          <linearGradient id={`${uid}-pLeaf`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#15803D" />
            <stop offset="52%" stopColor="#22C55E" />
            <stop offset="100%" stopColor="#A7F3D0" />
          </linearGradient>
        </defs>
        <ellipse cx="32" cy="56" rx="15" ry="3.5" fill="#0F172A" fillOpacity="0.12" />
        <path
          d="M12 49 C10 23, 28 9, 53 10 C50 35, 34 51, 12 49 Z"
          fill={`url(#${uid}-pLeaf)`}
        />
        <path
          d="M52 11 C40 23, 26 37, 9 53"
          fill="none"
          stroke="#ECFDF5"
          strokeOpacity="0.9"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M25 36 L23 25 M34 27 L32 18 M30 32 L41 33"
          fill="none"
          stroke="#DCFCE7"
          strokeOpacity="0.72"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={cn(
        "drop-shadow-[0_10px_14px_rgba(15,23,42,0.25)]",
        className
      )}
    >
      <defs>
        <radialGradient id={`${uid}-pBag`} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#52525B" />
          <stop offset="55%" stopColor="#27272A" />
          <stop offset="100%" stopColor="#09090B" />
        </radialGradient>
      </defs>
      <ellipse cx="32" cy="57" rx="16" ry="3.5" fill="#0F172A" fillOpacity="0.16" />
      <path
        d="M24 9 C27 7, 37 7, 40 9 L37 17 L44 21 C51 27, 52 44, 47 52 C42 56.5, 22 56.5, 17 52 C12 44, 13 27, 20 21 L27 17 Z"
        fill={`url(#${uid}-pBag)`}
      />
      <path
        d="M20 28 C18 35, 18 43, 21 48"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.26"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <rect x="25" y="15.5" width="14" height="3.6" rx="1.8" fill="#FBBF24" />
      <circle cx="32" cy="36" r="6.8" fill="#FACC15" fillOpacity="0.92" />
      <circle cx="32" cy="36" r="2.2" fill="#18181B" />
    </svg>
  );
}

/**
 * Floating Right Secondary 3D Accent Icon for Glassmorphic Top Category Cards.
 */
function CardSecondaryAccentIcon({
  id,
  className = "h-10 w-10 shrink-0 lg:h-11 lg:w-11",
}: {
  id: RouteKey;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");

  if (id === "studio") {
    return (
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className={cn(
          "drop-shadow-[0_10px_14px_rgba(5,150,105,0.28)]",
          className
        )}
      >
        <defs>
          <linearGradient id={`${uid}-gemTop`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#A7F3D0" />
            <stop offset="100%" stopColor="#34D399" />
          </linearGradient>
          <linearGradient id={`${uid}-gemBot`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
        </defs>
        {/* Faceted 3D Emerald Diamond */}
        <polygon points="18,14 46,14 56,27 32,54 8,27" fill={`url(#${uid}-gemBot)`} />
        <polygon points="18,14 46,14 40,27 24,27" fill={`url(#${uid}-gemTop)`} />
        <polygon points="8,27 24,27 18,14" fill="#6EE7B7" fillOpacity="0.82" />
        <polygon points="46,14 56,27 40,27" fill="#059669" fillOpacity="0.88" />
        <polygon points="24,27 40,27 32,54" fill="#34D399" fillOpacity="0.72" />
        <polyline
          points="8,27 56,27"
          fill="none"
          stroke="#ECFDF5"
          strokeOpacity="0.65"
          strokeWidth="1.2"
        />
        <path
          d="M52 10 L53.5 13.5 L57 15 L53.5 16.5 L52 20 L50.5 16.5 L47 15 L50.5 13.5 Z"
          fill="#10B981"
        />
      </svg>
    );
  }

  if (id === "mitra") {
    return (
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className={cn(
          "drop-shadow-[0_10px_14px_rgba(146,64,14,0.22)]",
          className
        )}
      >
        <defs>
          <linearGradient id={`${uid}-kLeft`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E6B98A" />
            <stop offset="100%" stopColor="#C1874E" />
          </linearGradient>
          <linearGradient id={`${uid}-kRight`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#B87D44" />
            <stop offset="100%" stopColor="#8C5828" />
          </linearGradient>
        </defs>
        <g transform="translate(6, 10)">
          <polygon points="26,0 52,14 26,28 0,14" fill="#F6D5AE" />
          <polygon points="0,14 26,28 26,46 0,32" fill={`url(#${uid}-kLeft)`} />
          <polygon points="26,28 52,14 52,32 26,46" fill={`url(#${uid}-kRight)`} />
          <polyline
            points="0,14 26,28 52,14"
            fill="none"
            stroke="#FEF3C7"
            strokeOpacity="0.72"
            strokeWidth="1.2"
          />
          <polygon points="18,4.2 34,13 27,17 11,8.2" fill="#FDE68A" fillOpacity="0.88" />
          <polygon points="12,20.5 19,24.4 19,31 12,27.1" fill="#FDE68A" fillOpacity="0.78" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={cn(
        "drop-shadow-[0_10px_14px_rgba(220,38,38,0.28)]",
        className
      )}
    >
      <defs>
        <linearGradient id={`${uid}-aTri`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="45%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#B91C1C" />
        </linearGradient>
      </defs>
      <path
        d="M28.5 11.5 C30.1 8.5, 33.9 8.5, 35.5 11.5 L53.5 45 C55 47.8, 53 51.5, 49.8 51.5 L14.2 51.5 C11 51.5, 9 47.8, 10.5 45 Z"
        fill={`url(#${uid}-aTri)`}
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <line
        x1="32"
        y1="23"
        x2="32"
        y2="35"
        stroke="#FFFFFF"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="32" cy="42.5" r="2.3" fill="#FFFFFF" />
    </svg>
  );
}

function Glossy3DMapPin({
  variant,
}: {
  variant: "emerald" | "amber" | "crimson";
}) {
  const uid = useId().replace(/:/g, "");

  const palette =
    variant === "emerald"
      ? { top: "#4ADE80", mid: "#16A34A", deep: "#14532D", inner: "#DCFCE7" }
      : variant === "amber"
        ? { top: "#FDE047", mid: "#D97706", deep: "#92400E", inner: "#FEF3C7" }
        : { top: "#FB7185", mid: "#DC2626", deep: "#881337", inner: "#FFE4E6" };

  return (
    <svg
      viewBox="0 0 46 58"
      aria-hidden="true"
      className="h-11 w-9 drop-shadow-[0_10px_14px_rgba(15,23,42,0.28)]"
    >
      <defs>
        <radialGradient id={`${uid}-pinGrad`} cx="35%" cy="28%" r="70%">
          <stop offset="0%" stopColor={palette.top} />
          <stop offset="55%" stopColor={palette.mid} />
          <stop offset="100%" stopColor={palette.deep} />
        </radialGradient>
      </defs>
      <ellipse
        cx="23"
        cy="54"
        rx="10"
        ry="3.2"
        fill="#0F172A"
        fillOpacity="0.22"
      />
      <path
        d="M23 4 C12.5 4, 4 12.5, 4 23 C4 35.5, 19.5 49.5, 22.2 52.8 C22.6 53.3, 23.4 53.3, 23.8 52.8 C26.5 49.5, 42 35.5, 42 23 C42 12.5, 33.5 4, 23 4 Z"
        fill={`url(#${uid}-pinGrad)`}
        stroke="#FFFFFF"
        strokeWidth="1.4"
      />
      <ellipse
        cx="16.5"
        cy="14"
        rx="4.5"
        ry="2.6"
        transform="rotate(-28 16.5 14)"
        fill="#FFFFFF"
        fillOpacity="0.55"
      />
      <circle cx="23" cy="22" r="7.5" fill={palette.deep} fillOpacity="0.45" />
      <circle cx="23" cy="22" r="4.2" fill={palette.inner} />
    </svg>
  );
}

export function HeroRouteStorySection() {
  const storyRef = useRef<HTMLElement>(null);
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [isRouteInteractive, setIsRouteInteractive] = useState(false);
  const [isHubHovered, setIsHubHovered] = useState(false);
  const [activeRoute, setActiveRoute] = useState<RouteKey | null>(null);

  const { scrollYProgress } = useScroll({
    target: storyRef,
    offset: ["start start", "end end"],
  });

  // Balanced spring synced on top of Lenis so motion follows scroll crisply at 60fps
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 30,
    mass: 0.45,
    restDelta: 0.0005,
  });

  useMotionValueEvent(smoothProgress, "change", (v) => {
    const nextInteractive = v >= 0.48;
    setIsRouteInteractive((prev) =>
      prev === nextInteractive ? prev : nextInteractive
    );
    if (!nextInteractive) {
      setIsHubHovered((prev) => (prev ? false : prev));
    }
  });

  // FASE 1 (0.00 - 0.25): Left Hero Fade & Right AR Dome Zoom-to-Center + Laser Scan
  const leftX = useTransform(smoothProgress, [0, 0.22], [-18, -88]);
  const leftOpacity = useTransform(smoothProgress, [0, 0.2], [1, 0]);
  const leftScale = useTransform(smoothProgress, [0, 0.22], [1, 0.94]);

  const domeCenterX = useTransform(smoothProgress, [0.02, 0.24], ["62%", "0%"]);
  const domeY = useTransform(smoothProgress, [0.02, 0.24, 0.44], [0, -10, -18]);
  const domeScale = useTransform(
    smoothProgress,
    [0.02, 0.24, 0.46],
    [1, 1.12, 1.32]
  );
  const domeOpacity = useTransform(smoothProgress, [0.26, 0.44], [1, 0]);

  const scanBeamOpacity = useTransform(
    smoothProgress,
    [0.05, 0.1, 0.25, 0.3],
    [0, 1, 1, 0]
  );
  const scanBeamY = useTransform(smoothProgress, [0.06, 0.25], [-165, 165]);

  const lock1Opacity = useTransform(
    smoothProgress,
    [0.09, 0.14, 0.26, 0.31],
    [0, 1, 1, 0]
  );
  const lock1Scale = useTransform(smoothProgress, [0.09, 0.14], [0.82, 1]);

  const lock2Opacity = useTransform(
    smoothProgress,
    [0.14, 0.19, 0.26, 0.31],
    [0, 1, 1, 0]
  );
  const lock2Scale = useTransform(smoothProgress, [0.14, 0.19], [0.82, 1]);

  const lock3Opacity = useTransform(
    smoothProgress,
    [0.19, 0.24, 0.27, 0.32],
    [0, 1, 1, 0]
  );
  const lock3Scale = useTransform(smoothProgress, [0.19, 0.24], [0.82, 1]);

  const auditProgress = useTransform(smoothProgress, [0.04, 0.26], [0, 1]);
  const metricOpacity = useTransform(
    smoothProgress,
    [0, 0.22, 0.3],
    [1, 1, 0]
  );

  // FASE 2 (0.25 - 0.55): Dome Cross-Fade to Shared Hub Mascot & 3 Rising Category Cards
  const orbOpacity = useTransform(
    smoothProgress,
    [0.24, 0.3, 0.42, 0.48],
    [0, 1, 1, 0]
  );
  const orbPetX = useTransform(smoothProgress, [0.24, 0.48], [-115, -340]);
  const orbPetY = useTransform(smoothProgress, [0.24, 0.48], [25, -210]);
  const orbPetScale = useTransform(smoothProgress, [0.24, 0.48], [1, 0.85]);

  const orbLeafX = useTransform(smoothProgress, [0.25, 0.49], [-55, 0]);
  const orbLeafY = useTransform(smoothProgress, [0.25, 0.49], [-25, -210]);
  const orbLeafScale = useTransform(smoothProgress, [0.25, 0.49], [1, 0.85]);

  const orbBoxX = useTransform(smoothProgress, [0.26, 0.5], [-25, 340]);
  const orbBoxY = useTransform(smoothProgress, [0.26, 0.5], [65, -210]);
  const orbBoxScale = useTransform(smoothProgress, [0.26, 0.5], [1, 0.85]);

  const headerOpacity = useTransform(smoothProgress, [0.28, 0.44], [0, 1]);
  const headerY = useTransform(smoothProgress, [0.28, 0.44], [24, 0]);

  const card1Opacity = useTransform(smoothProgress, [0.33, 0.46], [0, 1]);
  const card1X = useTransform(smoothProgress, [0.33, 0.51], [140, 0]);
  const card1Y = useTransform(smoothProgress, [0.33, 0.51], [110, 0]);
  const card1Scale = useTransform(smoothProgress, [0.33, 0.51], [0.72, 1]);

  const card2Opacity = useTransform(smoothProgress, [0.35, 0.48], [0, 1]);
  const card2Y = useTransform(smoothProgress, [0.35, 0.53], [110, 0]);
  const card2Scale = useTransform(smoothProgress, [0.35, 0.53], [0.72, 1]);

  const card3Opacity = useTransform(smoothProgress, [0.37, 0.5], [0, 1]);
  const card3X = useTransform(smoothProgress, [0.37, 0.55], [-140, 0]);
  const card3Y = useTransform(smoothProgress, [0.37, 0.55], [110, 0]);
  const card3Scale = useTransform(smoothProgress, [0.37, 0.55], [0.72, 1]);

  const hubOpacity = useTransform(smoothProgress, [0.24, 0.34], [0, 1]);
  const hubX = useTransform(smoothProgress, [0.25, 0.5], [48, 0]);
  const hubY = useTransform(smoothProgress, [0.25, 0.52], [-18, 0]);
  const hubScale = useTransform(smoothProgress, [0.25, 0.52], [1.55, 1]);
  const hubEntryRotateY = useTransform(smoothProgress, [0.25, 0.52], [-360, 0]);
  const hubGlowOpacity = useTransform(smoothProgress, [0.4, 0.56], [0, 1]);

  // FASE 3 (0.50 - 0.80): Pedestal Disc Expands Into 3D Bantul Map + SVG Laser Conduits
  const routeBackdropOpacity = useTransform(smoothProgress, [0.28, 0.5], [0, 1]);
  const mapOpacity = useTransform(smoothProgress, [0.44, 0.58], [0, 1]);
  const mapScaleX = useTransform(smoothProgress, [0.46, 0.72], [0.45, 1]);
  const mapScaleY = useTransform(smoothProgress, [0.46, 0.72], [0.5, 1]);
  const mapRotateX = useTransform(smoothProgress, [0.46, 0.74], [25, 0]);

  const conduitsVisibleOpacity = useTransform(smoothProgress, [0.5, 0.54], [0, 1]);
  const upperPathLength = useTransform(smoothProgress, [0.52, 0.66], [0, 1]);
  const lowerPathLength = useTransform(smoothProgress, [0.62, 0.8], [0, 1]);
  const conduitGlowOpacity = useTransform(smoothProgress, [0.74, 0.84], [0, 1]);

  // FASE 4 (0.78 - 1.00 with 0.88 - 1.00 Dwell Buffer): Studio Card + 3 Bouncing Map Pins
  const studioCardOpacity = useTransform(smoothProgress, [0.78, 0.84], [0, 1]);
  const studioCardX = useTransform(smoothProgress, [0.78, 0.87], [-24, 0]);
  const studioCardScale = useTransform(
    smoothProgress,
    [0.78, 0.84, 0.88],
    [0.65, 1.05, 1]
  );

  const pin1Opacity = useTransform(smoothProgress, [0.78, 0.81], [0, 1]);
  const pin1Scale = useTransform(
    smoothProgress,
    [0.78, 0.83, 0.86],
    [0, 1.1, 1]
  );

  const pin2Opacity = useTransform(smoothProgress, [0.8, 0.83], [0, 1]);
  const pin2Scale = useTransform(
    smoothProgress,
    [0.8, 0.85, 0.88],
    [0, 1.1, 1]
  );

  const pin3Opacity = useTransform(smoothProgress, [0.82, 0.85], [0, 1]);
  const pin3Scale = useTransform(
    smoothProgress,
    [0.82, 0.87, 0.9],
    [0, 1.1, 1]
  );

  // Mobile (< 768px) Shared-Element Sticky Morph Transforms
  const mobileHeroOpacity = useTransform(smoothProgress, [0, 0.22], [1, 0]);
  const mobileHeroY = useTransform(smoothProgress, [0, 0.24], [0, -40]);
  const mobileDomeScale = useTransform(
    smoothProgress,
    [0, 0.24, 0.36],
    [1, 1.14, 1.24]
  );
  const mobileDomeOpacity = useTransform(smoothProgress, [0.22, 0.36], [1, 0]);
  const mobileMascotScale = useTransform(
    smoothProgress,
    [0.2, 0.5],
    [1.45, 0.85]
  );
  const mobileMascotY = useTransform(smoothProgress, [0.2, 0.5], [76, 0]);
  const mobileOrbY = useTransform(smoothProgress, [0.24, 0.48], [55, -135]);
  const mobileCard1Y = useTransform(smoothProgress, [0.32, 0.5], [34, 0]);
  const mobileCard2Y = useTransform(smoothProgress, [0.35, 0.52], [34, 0]);
  const mobileCard3Y = useTransform(smoothProgress, [0.38, 0.54], [34, 0]);

  // Magnetic 3D Cursor Tilt for Hero Dome
  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);
  const tiltRotateX = useSpring(rawTiltX, { stiffness: 190, damping: 24 });
  const tiltRotateY = useSpring(rawTiltY, { stiffness: 190, damping: 24 });

  const handleStagePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || isRouteInteractive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    rawTiltX.set(Math.max(-4, Math.min(4, -py * 8)));
    rawTiltY.set(Math.max(-5, Math.min(5, px * 10)));
  };

  const handleStagePointerLeave = () => {
    rawTiltX.set(0);
    rawTiltY.set(0);
  };

  const getRouteOpacity = (route: RouteKey) => {
    if (!activeRoute) return 1;
    return activeRoute === route ? 1 : 0.28;
  };

  const cardMotionStyles = [
    { opacity: card1Opacity, x: card1X, y: card1Y, scale: card1Scale },
    { opacity: card2Opacity, y: card2Y, scale: card2Scale },
    { opacity: card3Opacity, x: card3X, y: card3Y, scale: card3Scale },
  ];

  const pinMotionStyles = [
    { opacity: pin1Opacity, scale: pin1Scale },
    { opacity: pin2Opacity, scale: pin2Scale },
    { opacity: pin3Opacity, scale: pin3Scale },
  ];

  return (
    <section
      ref={storyRef}
      aria-label="Hero Kubah AR dan Peta Rute Pengalihan Bantul DAURIVA"
      className={cn(
        "relative bg-gradient-to-r from-[#CCF4DF] via-[#ECF9F2] to-white",
        !shouldReduceMotion && "h-[230vh] md:h-[300vh]"
      )}
    >
      {/* Unified Green-Tinted Technical Grid & Soft Shaded Squares on Right Half */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-full md:w-[60%]"
        style={{
          maskImage: "linear-gradient(to right, transparent, black 26%)",
          WebkitMaskImage: "linear-gradient(to right, transparent, black 26%)",
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-l from-emerald-100/55 via-emerald-50/30 to-transparent" />
        <svg className="h-full w-full">
          <defs>
            <pattern
              id="hero-green-grid"
              width="192"
              height="192"
              patternUnits="userSpaceOnUse"
            >
              <rect
                x="32"
                y="32"
                width="32"
                height="32"
                fill="#10B981"
                fillOpacity="0.065"
              />
              <rect
                x="128"
                y="0"
                width="32"
                height="32"
                fill="#10B981"
                fillOpacity="0.05"
              />
              <rect
                x="96"
                y="96"
                width="32"
                height="32"
                fill="#10B981"
                fillOpacity="0.085"
              />
              <rect
                x="0"
                y="128"
                width="32"
                height="32"
                fill="#10B981"
                fillOpacity="0.045"
              />
              <rect
                x="160"
                y="128"
                width="32"
                height="32"
                fill="#10B981"
                fillOpacity="0.07"
              />
              <rect
                x="64"
                y="160"
                width="32"
                height="32"
                fill="#10B981"
                fillOpacity="0.055"
              />
              <path
                d="M 0 0 H 192 M 0 32 H 192 M 0 64 H 192 M 0 96 H 192 M 0 128 H 192 M 0 160 H 192 M 0 0 V 192 M 32 0 V 192 M 64 0 V 192 M 96 0 V 192 M 128 0 V 192 M 160 0 V 192"
                fill="none"
                stroke="#10B981"
                strokeOpacity="0.14"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#hero-green-grid)" />
        </svg>
      </div>

      {/* Footer Anchor Point Landing Inside Full Phase 4 Route View (~90% Progress) */}
      <div
        id="alur-pengalihan"
        aria-hidden="true"
        className="pointer-events-none absolute top-[60%] left-0 h-px w-px"
      />

      {/* ===================================================================== */}
      {/* DESKTOP STICKY SCROLLYTELLING STAGE (md+ & normal motion)             */}
      {/* ===================================================================== */}
      {!shouldReduceMotion && (
        <div className="hidden md:sticky md:top-0 md:flex md:h-screen md:flex-col md:overflow-hidden md:pt-[72px] md:pb-3">
          {/* Rich Left-Side Emerald Atmospheric Gradient on Hero Stage */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-0 w-[62%]"
            style={{
              background:
                "radial-gradient(ellipse 72% 64% at 0% 18%, rgba(16, 185, 129, 0.30) 0%, rgba(52, 211, 153, 0.16) 42%, transparent 78%), radial-gradient(ellipse 68% 60% at 4% 86%, rgba(16, 185, 129, 0.24) 0%, rgba(110, 231, 183, 0.14) 45%, transparent 80%), linear-gradient(90deg, rgba(167, 243, 208, 0.45) 0%, rgba(209, 250, 229, 0.16) 48%, transparent 100%)",
            }}
          />

          {/* Rich Soft-Mint Atmospheric Backdrop Fading In Smoothly Across Phases 2-4 */}
          <motion.div
            aria-hidden="true"
            style={{ opacity: routeBackdropOpacity }}
            className="pointer-events-none absolute inset-0 z-0"
          >
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse 85% 78% at 50% 54%, #BFEFD7 0%, #D3F5E4 48%, #E5F9EF 100%)",
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(circle at 50% 42%, rgba(255, 255, 255, 0.35) 0%, transparent 58%)",
              }}
            />
          </motion.div>

          <div className="relative z-20 mx-auto flex h-full w-full max-w-7xl flex-col justify-center px-5 sm:px-8">
            {/* LAYER A: HERO COPY + 3D AR DOME (FASE 1 -> FASE 2 DISSOLVE) */}
            <div
              aria-hidden={isRouteInteractive}
              className={cn(
                "pointer-events-none absolute inset-0 z-20 flex items-center px-5 sm:px-8",
                isRouteInteractive && "select-none"
              )}
            >
              <div className="relative grid w-full grid-cols-12 items-center gap-8">
                {/* Left Copy Block */}
                <motion.div
                  style={{ x: leftX, opacity: leftOpacity, scale: leftScale }}
                  className={cn(
                    "col-span-6 min-w-0 space-y-6 will-change-transform md:pr-6 lg:space-y-7 lg:pr-10",
                    isRouteInteractive ? "pointer-events-none" : "pointer-events-auto"
                  )}
                >
                  <div className="inline-flex items-center rounded-full border border-zinc-200/90 bg-white/95 px-4.5 py-2 text-xs font-semibold text-zinc-700 shadow-xs lg:text-sm">
                    <span>DAURIVA • Ekosistem Pemilah Sampah Bantul</span>
                  </div>

                  <h1 className="text-5xl font-extrabold tracking-[-0.035em] leading-[1.03] text-zinc-900 lg:text-[72px] xl:text-[80px]">
                    Pilah Sampah
                    <br />
                    Tanpa{" "}
                    <span className="relative isolate inline-block">
                      <span className="relative z-10">Bingung.</span>
                      <svg
                        viewBox="0 0 240 28"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-1.5 left-0 z-0 h-5 w-full lg:h-6"
                      >
                        <path
                          d="M 4 21 Q 116 4, 210 15"
                          fill="none"
                          stroke="#10B981"
                          strokeWidth="6"
                          strokeLinecap="round"
                        />
                        <path
                          d="M 219 16 Q 227 17, 235 19"
                          fill="none"
                          stroke="#10B981"
                          strokeWidth="6"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                  </h1>

                  <p className="max-w-xl text-base leading-relaxed text-zinc-600 lg:text-[19px] xl:text-[21px]">
                    Pindai sampah dengan kamera, pisahkan yang bernilai dari
                    residu, dan temukan titik setor terdekat dalam hitungan
                    detik.
                  </p>

                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <Link
                      href="/scan"
                      tabIndex={isRouteInteractive ? -1 : 0}
                      className="inline-flex items-center justify-center gap-2.5 rounded-full bg-[#0F5132] px-8 py-4 text-sm font-semibold text-white shadow-lg shadow-emerald-950/20 transition-all duration-150 hover:bg-[#146C43] active:scale-[0.98] lg:text-base"
                    >
                      <span>Mulai Pindai</span>
                      <ArrowRight className="h-4.5 w-4.5" aria-hidden="true" />
                    </Link>

                    <Link
                      href="/peta"
                      tabIndex={isRouteInteractive ? -1 : 0}
                      className="inline-flex items-center justify-center rounded-full border border-zinc-200 bg-white px-8 py-4 text-sm font-semibold text-zinc-800 shadow-xs transition-all duration-150 hover:bg-zinc-50 active:scale-[0.98] lg:text-base"
                    >
                      Lihat Peta Setor
                    </Link>
                  </div>
                </motion.div>
              </div>

              {/* Centered AR Dome Wrapper Sliding From Right Hero Column -> Viewport Center */}
              <div className="pointer-events-none absolute top-1/2 left-1/2 w-[clamp(340px,min(39vw,62vh),570px)] -translate-x-1/2 -translate-y-1/2">
                <motion.div
                  onPointerMove={handleStagePointerMove}
                  onPointerLeave={handleStagePointerLeave}
                  style={{
                    x: domeCenterX,
                    y: domeY,
                    opacity: domeOpacity,
                    rotateX: tiltRotateX,
                    rotateY: tiltRotateY,
                    transformPerspective: 1000,
                  }}
                  className={cn(
                    "relative flex flex-col items-center will-change-transform",
                    isRouteInteractive ? "pointer-events-none" : "pointer-events-auto"
                  )}
                >
                  <motion.div
                    style={{ scale: domeScale }}
                    animate={{ y: [0, -5, 0] }}
                    transition={{
                      duration: 5.5,
                      repeat: Number.POSITIVE_INFINITY,
                      ease: "easeInOut",
                    }}
                    className="relative w-full will-change-transform"
                  >
                    <Image
                      src="/images/hero-ar-dome.png"
                      alt="Kubah kaca AR DAURIVA dengan robot pemindai laser hijau emerald, botol plastik PET, daun organik, dan kardus di atas piringan topografi Bantul"
                      width={947}
                      height={935}
                      priority
                      fetchPriority="high"
                      sizes="(max-width: 768px) 235px, 430px"
                      draggable={false}
                      className="h-auto w-full select-none object-contain drop-shadow-[0_24px_30px_rgba(6,78,59,0.12)]"
                    />

                    {/* GPU Transform Laser Sweep Inside Clipped Crystal Dome */}
                    <div className="pointer-events-none absolute inset-0 z-20">
                      <motion.div
                        aria-hidden="true"
                        style={{ opacity: scanBeamOpacity }}
                        className="absolute inset-[5%_10%_16%_10%] flex items-center overflow-hidden rounded-full border border-emerald-400/40 shadow-[inset_0_0_28px_rgba(16,185,129,0.22)]"
                      >
                        <motion.div
                          style={{ y: scanBeamY }}
                          className="w-full will-change-transform"
                        >
                          <div className="h-14 -translate-y-full bg-gradient-to-t from-emerald-400/28 via-emerald-300/12 to-transparent" />
                          <div className="h-[2.5px] w-full bg-emerald-400 shadow-[0_0_18px_4px_rgba(16,185,129,0.8)]" />
                        </motion.div>
                      </motion.div>

                      {/* AR Target Lock 1: Botol PET */}
                      <motion.div
                        style={{ opacity: lock1Opacity, scale: lock1Scale }}
                        className="absolute bottom-[34%] left-[7%] flex items-center gap-1.5 will-change-transform"
                      >
                        <ArCornerReticle
                          borderColorClass="border-sky-400"
                          dotColorClass="bg-sky-400 text-sky-400"
                        />
                        <div className="rounded-lg border border-sky-200/90 bg-white/95 px-2 py-1 shadow-md backdrop-blur-md">
                          <p className="text-[10px] font-bold leading-tight text-zinc-900">
                            PET Utuh
                          </p>
                          <p className="font-mono text-[8.5px] font-semibold text-sky-700">
                            +40 Poin • Studio 3D
                          </p>
                        </div>
                      </motion.div>

                      {/* AR Target Lock 2: Daun Organik */}
                      <motion.div
                        style={{ opacity: lock2Opacity, scale: lock2Scale }}
                        className="absolute top-[33%] left-[24%] flex items-center gap-1.5 will-change-transform"
                      >
                        <ArCornerReticle
                          borderColorClass="border-emerald-400"
                          dotColorClass="bg-emerald-400 text-emerald-400"
                        />
                        <div className="rounded-lg border border-emerald-200/90 bg-white/95 px-2 py-1 shadow-md backdrop-blur-md">
                          <p className="text-[10px] font-bold leading-tight text-zinc-900">
                            Organik Segar
                          </p>
                          <p className="font-mono text-[8.5px] font-semibold text-emerald-700">
                            +30 Poin • Mitra Kompos
                          </p>
                        </div>
                      </motion.div>

                      {/* AR Target Lock 3: Kardus / Residu */}
                      <motion.div
                        style={{ opacity: lock3Opacity, scale: lock3Scale }}
                        className="absolute bottom-[19%] left-[29%] flex items-center gap-1.5 will-change-transform"
                      >
                        <ArCornerReticle
                          borderColorClass="border-amber-400"
                          dotColorClass="bg-amber-400 text-amber-400"
                        />
                        <div className="rounded-lg border border-amber-200/90 bg-white/95 px-2 py-1 shadow-md backdrop-blur-md">
                          <p className="text-[10px] font-bold leading-tight text-zinc-900">
                            Audit Residu
                          </p>
                          <p className="font-mono text-[8.5px] font-semibold text-amber-700">
                            Bank Sampah / Blokir TPA
                          </p>
                        </div>
                      </motion.div>
                    </div>
                  </motion.div>

                  {/* Compact Metric Capsule + Scrub Progress Bar */}
                  <motion.div
                    style={{ opacity: metricOpacity }}
                    className="relative z-20 -mt-5 overflow-hidden rounded-full border border-zinc-200/80 bg-white/95 px-6 py-2.5 text-xs text-zinc-700 shadow-[0_12px_28px_-8px_rgba(15,23,42,0.12)] backdrop-blur-md tabular-metrics lg:text-sm"
                  >
                    <div className="inline-flex items-center gap-2.5 whitespace-nowrap">
                      <strong className="font-bold text-zinc-900">94%</strong>
                      <span>Akurasi Audit</span>
                      <span aria-hidden="true" className="text-zinc-300">
                        •
                      </span>
                      <strong className="font-bold text-zinc-900">
                        1.240 kg
                      </strong>
                      <span>Dialihkan dari TPA</span>
                    </div>
                    <motion.div
                      aria-hidden="true"
                      style={{ scaleX: auditProgress }}
                      className="absolute inset-x-0 bottom-0 h-[2.5px] origin-left bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-600"
                    />
                  </motion.div>
                </motion.div>
              </div>
            </div>

            {/* LAYER B: 3 RISING FLYING WASTE ORBS (FASE 2 MORPH BRIDGE) */}
            <motion.div
              aria-hidden="true"
              style={{ opacity: orbOpacity }}
              className="pointer-events-none absolute top-1/2 left-1/2 z-30 -translate-x-1/2 -translate-y-1/2"
            >
              <motion.div
                style={{ x: orbPetX, y: orbPetY, scale: orbPetScale }}
                className="flex h-24 w-24 items-center justify-center rounded-[26px] border-2 border-emerald-400/80 bg-white/95 p-2.5 shadow-[0_20px_42px_-10px_rgba(16,185,129,0.35)] backdrop-blur-md will-change-transform lg:h-28 lg:w-28"
              >
                <TopCardWasteIllustration
                  id="studio"
                  className="h-20 w-20 lg:h-22 lg:w-22"
                />
              </motion.div>

              <motion.div
                style={{ x: orbLeafX, y: orbLeafY, scale: orbLeafScale }}
                className="absolute top-0 left-0 flex h-24 w-24 items-center justify-center rounded-[26px] border-2 border-amber-400/80 bg-white/95 p-2.5 shadow-[0_20px_42px_-10px_rgba(217,119,6,0.3)] backdrop-blur-md will-change-transform lg:h-28 lg:w-28"
              >
                <TopCardWasteIllustration
                  id="mitra"
                  className="h-20 w-20 lg:h-22 lg:w-22"
                />
              </motion.div>

              <motion.div
                style={{ x: orbBoxX, y: orbBoxY, scale: orbBoxScale }}
                className="absolute top-0 left-0 flex h-24 w-24 items-center justify-center rounded-[26px] border-2 border-rose-400/80 bg-white/95 p-2.5 shadow-[0_20px_42px_-10px_rgba(220,38,38,0.3)] backdrop-blur-md will-change-transform lg:h-28 lg:w-28"
              >
                <TopCardWasteIllustration
                  id="residu"
                  className="h-20 w-20 lg:h-22 lg:w-22"
                />
              </motion.div>
            </motion.div>

            {/* LAYER C: ROUTE MAP STAGE (FASE 2 CARDS + FASE 3 MAP + FASE 4 PINS) */}
            <div
              className={cn(
                "relative z-25 mx-auto flex w-full max-w-6xl flex-col",
                isRouteInteractive ? "pointer-events-auto" : "pointer-events-none"
              )}
            >
              {/* Route Map Section Title */}
              <motion.div
                style={{ opacity: headerOpacity, y: headerY }}
                className="text-center will-change-transform"
              >
                <h2 className="text-2xl font-extrabold tracking-tight leading-[1.14] text-zinc-900 lg:text-[36px]">
                  Audit Foto, Olah Jadi Karya, atau Alihkan ke Mitra Bantul
                </h2>
                <p className="mx-auto mt-1.5 max-w-2xl text-xs leading-relaxed text-zinc-600 lg:text-sm">
                  Utamakan daur ulang kreatif di rumah &amp; sekolah, lalu arahkan
                  sisa terpilah ke Mitra Kompos dan Bank Sampah Bantul.
                </p>
              </motion.div>

              {/* Top Row: 3 Frosted Glassmorphic Category Cards With Left & Right 3D Objects */}
              <div className="relative z-30 mt-4 grid grid-cols-3 gap-3.5 lg:mt-5 lg:gap-5">
                {TOP_AUDIT_CARDS.map((card, idx) => {
                  const isActive = activeRoute === card.id;
                  return (
                    <motion.button
                      key={card.id}
                      type="button"
                      tabIndex={isRouteInteractive ? 0 : -1}
                      style={cardMotionStyles[idx]}
                      onMouseEnter={() =>
                        isRouteInteractive && setActiveRoute(card.id)
                      }
                      onMouseLeave={() => setActiveRoute(null)}
                      onFocus={() =>
                        isRouteInteractive && setActiveRoute(card.id)
                      }
                      onBlur={() => setActiveRoute(null)}
                      onClick={() =>
                        isRouteInteractive &&
                        setActiveRoute((prev) =>
                          prev === card.id ? null : card.id
                        )
                      }
                      className={cn(
                        "relative flex w-full cursor-pointer items-center justify-between gap-2.5 overflow-hidden rounded-2xl border border-white/80 bg-white/46 px-3.5 py-3 text-left shadow-[0_18px_40px_-14px_rgba(6,78,59,0.18),inset_0_1px_1px_rgba(255,255,255,0.88)] backdrop-blur-xl transition-all duration-200 will-change-transform hover:-translate-y-0.5 hover:bg-white/62 focus:outline-none lg:gap-3 lg:px-4 lg:py-3.5",
                        isActive && card.activeRingClass
                      )}
                    >
                      {/* Subtle Colored Reflection Glow Along Bottom Glass Edge */}
                      <span
                        aria-hidden="true"
                        className={cn(
                          "pointer-events-none absolute inset-x-6 -bottom-3 h-8 rounded-full blur-xl",
                          card.bottomTintClass
                        )}
                      />

                      <CardPrimaryWasteIcon
                        id={card.id}
                        className="relative z-10 h-11 w-11 shrink-0 lg:h-12 lg:w-12"
                      />

                      <div className="relative z-10 min-w-0 flex-1 space-y-1">
                        <p className="truncate text-xs font-bold text-zinc-900 lg:text-[14.5px]">
                          {card.title}
                        </p>
                        <div
                          className={cn(
                            "inline-flex flex-wrap items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] lg:text-[11px]",
                            card.pillContainerClass
                          )}
                        >
                          <span className={card.pointsBadgeClass}>
                            {card.pointsLabel}
                          </span>
                          <span className="opacity-85">
                            • {card.subtitleLabel}
                          </span>
                        </div>
                      </div>

                      <CardSecondaryAccentIcon
                        id={card.id}
                        className="relative z-10 h-10 w-10 shrink-0 lg:h-11 lg:w-11"
                      />
                    </motion.button>
                  );
                })}
              </div>

              {/* Map & Conduits Visual Canvas (Fits Cleanly Inside 100vh) */}
              <div className="relative mt-1 h-[clamp(315px,48vh,465px)] w-full">
                {/* FASE 3: Pedestal Disc Expanding Into 3D Bantul Relief Map */}
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-10 mx-auto w-full max-w-[960px]"
                  style={{ perspective: "1100px" }}
                >
                  <motion.div
                    style={{
                      opacity: mapOpacity,
                      scaleX: mapScaleX,
                      scaleY: mapScaleY,
                      rotateX: mapRotateX,
                      transformPerspective: 1100,
                    }}
                    className="origin-bottom will-change-transform"
                  >
                    <Image
                      src="/images/bantul-3d-relief-map.png"
                      alt="Peta relief topografi 3D wilayah Kabupaten Bantul beserta dataran rendah Sewon dan perbukitan Piyungan"
                      width={1219}
                      height={496}
                      loading="lazy"
                      decoding="async"
                      sizes="(max-width: 768px) 100vw, 960px"
                      draggable={false}
                      className="h-auto w-full select-none object-contain drop-shadow-[0_24px_38px_rgba(6,78,59,0.14)]"
                    />
                  </motion.div>
                </div>

                {/* FASE 3: Self-Drawing Gradient Laser Conduits + Studio Branch */}
                <motion.svg
                  viewBox="0 0 1000 500"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  style={{ opacity: conduitsVisibleOpacity }}
                  className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                >
                  <defs>
                    <linearGradient
                      id="story-conduit-studio"
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor="#34D399" />
                      <stop offset="50%" stopColor="#10B981" />
                      <stop offset="100%" stopColor="#059669" />
                    </linearGradient>
                    <linearGradient
                      id="story-conduit-mitra"
                      x1="0%"
                      y1="0%"
                      x2="0%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor="#FBBF24" />
                      <stop offset="55%" stopColor="#F59E0B" />
                      <stop offset="100%" stopColor="#D97706" />
                    </linearGradient>
                    <linearGradient
                      id="story-conduit-residu"
                      x1="100%"
                      y1="0%"
                      x2="0%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor="#FB7185" />
                      <stop offset="55%" stopColor="#EF4444" />
                      <stop offset="100%" stopColor="#DC2626" />
                    </linearGradient>
                  </defs>

                  {/* STUDIO & SEWON GREEN PATHS */}
                  <g
                    style={{
                      opacity: getRouteOpacity("studio"),
                      transition: "opacity 200ms ease",
                    }}
                  >
                    <motion.path
                      d="M 166 0 C 166 78, 330 130, 500 130 C 375 145, 325 225, 325 352"
                      fill="none"
                      stroke="#10B981"
                      strokeOpacity="0.18"
                      strokeWidth="16"
                      strokeLinecap="round"
                      style={{ opacity: conduitGlowOpacity }}
                    />
                    {/* Branch Glow to Studio Olah 3D Card */}
                    <motion.path
                      d="M 500 130 C 310 130, 145 215, 115 365"
                      fill="none"
                      stroke="#10B981"
                      strokeOpacity="0.16"
                      strokeWidth="14"
                      strokeLinecap="round"
                      style={{ opacity: conduitGlowOpacity }}
                    />
                    <motion.path
                      d="M 166 0 C 166 78, 330 130, 500 130"
                      fill="none"
                      stroke="url(#story-conduit-studio)"
                      strokeWidth="7"
                      strokeLinecap="round"
                      style={{ pathLength: upperPathLength }}
                    />
                    {/* Branch to Left Studio Card */}
                    <motion.path
                      d="M 500 130 C 310 130, 145 215, 115 365"
                      fill="none"
                      stroke="url(#story-conduit-studio)"
                      strokeWidth="6.5"
                      strokeLinecap="round"
                      style={{ pathLength: lowerPathLength }}
                    />
                    {/* Branch to Mitra Kompos Sewon */}
                    <motion.path
                      d="M 500 130 C 375 145, 325 225, 325 352"
                      fill="none"
                      stroke="url(#story-conduit-studio)"
                      strokeWidth="7"
                      strokeLinecap="round"
                      style={{ pathLength: lowerPathLength }}
                    />
                    <motion.path
                      d="M 500 130 C 310 130, 145 215, 115 365"
                      fill="none"
                      stroke="#ECFDF5"
                      strokeWidth="2.2"
                      strokeDasharray="10 22"
                      strokeLinecap="round"
                      style={{ opacity: conduitGlowOpacity }}
                      animate={{ strokeDashoffset: [0, -64] }}
                      transition={{
                        duration: 2.3,
                        repeat: Number.POSITIVE_INFINITY,
                        ease: "linear",
                      }}
                    />
                    <motion.path
                      d="M 166 0 C 166 78, 330 130, 500 130 C 375 145, 325 225, 325 352"
                      fill="none"
                      stroke="#ECFDF5"
                      strokeWidth="2.2"
                      strokeDasharray="10 22"
                      strokeLinecap="round"
                      style={{ opacity: conduitGlowOpacity }}
                      animate={{ strokeDashoffset: [0, -64] }}
                      transition={{
                        duration: 2.1,
                        repeat: Number.POSITIVE_INFINITY,
                        ease: "linear",
                      }}
                    />
                  </g>

                  {/* MITRA / BANK SAMPAH AMBER PATH */}
                  <g
                    style={{
                      opacity: getRouteOpacity("mitra"),
                      transition: "opacity 200ms ease",
                    }}
                  >
                    <motion.path
                      d="M 500 0 L 500 412"
                      fill="none"
                      stroke="#F59E0B"
                      strokeOpacity="0.18"
                      strokeWidth="16"
                      strokeLinecap="round"
                      style={{ opacity: conduitGlowOpacity }}
                    />
                    <motion.path
                      d="M 500 0 L 500 130"
                      fill="none"
                      stroke="url(#story-conduit-mitra)"
                      strokeWidth="7"
                      strokeLinecap="round"
                      style={{ pathLength: upperPathLength }}
                    />
                    <motion.path
                      d="M 500 130 L 500 412"
                      fill="none"
                      stroke="url(#story-conduit-mitra)"
                      strokeWidth="7"
                      strokeLinecap="round"
                      style={{ pathLength: lowerPathLength }}
                    />
                    <motion.path
                      d="M 500 0 L 500 412"
                      fill="none"
                      stroke="#FFFBEB"
                      strokeWidth="2.2"
                      strokeDasharray="10 22"
                      strokeLinecap="round"
                      style={{ opacity: conduitGlowOpacity }}
                      animate={{ strokeDashoffset: [0, -64] }}
                      transition={{
                        duration: 2.0,
                        repeat: Number.POSITIVE_INFINITY,
                        ease: "linear",
                      }}
                    />
                  </g>

                  {/* RESIDU / TPA PIYUNGAN CRIMSON PATH */}
                  <g
                    style={{
                      opacity: getRouteOpacity("residu"),
                      transition: "opacity 200ms ease",
                    }}
                  >
                    <motion.path
                      d="M 834 0 C 834 78, 670 130, 500 130 C 635 130, 695 220, 695 352"
                      fill="none"
                      stroke="#EF4444"
                      strokeOpacity="0.18"
                      strokeWidth="16"
                      strokeLinecap="round"
                      style={{ opacity: conduitGlowOpacity }}
                    />
                    <motion.path
                      d="M 834 0 C 834 78, 670 130, 500 130"
                      fill="none"
                      stroke="url(#story-conduit-residu)"
                      strokeWidth="7"
                      strokeLinecap="round"
                      style={{ pathLength: upperPathLength }}
                    />
                    <motion.path
                      d="M 500 130 C 635 130, 695 220, 695 352"
                      fill="none"
                      stroke="url(#story-conduit-residu)"
                      strokeWidth="7"
                      strokeLinecap="round"
                      style={{ pathLength: lowerPathLength }}
                    />
                    <motion.path
                      d="M 834 0 C 834 78, 670 130, 500 130 C 635 130, 695 220, 695 352"
                      fill="none"
                      stroke="#FFF1F2"
                      strokeWidth="2.2"
                      strokeDasharray="10 22"
                      strokeLinecap="round"
                      style={{ opacity: conduitGlowOpacity }}
                      animate={{ strokeDashoffset: [0, -64] }}
                      transition={{
                        duration: 2.4,
                        repeat: Number.POSITIVE_INFINITY,
                        ease: "linear",
                      }}
                    />
                  </g>
                </motion.svg>

                {/* FASE 2 SHARED ELEMENT: Robot Orb Landing Straight Into Center Hub */}
                <div
                  style={{ perspective: "900px" }}
                  className={cn(
                    "absolute top-[26%] left-1/2 z-30 -translate-x-1/2 -translate-y-1/2",
                    isRouteInteractive ? "pointer-events-auto" : "pointer-events-none"
                  )}
                >
                  <motion.div
                    aria-hidden="true"
                    style={{ opacity: hubGlowOpacity }}
                    className="pointer-events-none absolute inset-0 scale-125 rounded-full bg-emerald-400/25 blur-2xl"
                  />
                  <motion.div
                    onMouseEnter={() => isRouteInteractive && setIsHubHovered(true)}
                    onMouseLeave={() => setIsHubHovered(false)}
                    style={{
                      opacity: hubOpacity,
                      x: hubX,
                      y: hubY,
                      scale: hubScale,
                      rotateY: hubEntryRotateY,
                      transformPerspective: 900,
                      transformStyle: "preserve-3d",
                    }}
                    className="relative h-28 w-28 cursor-pointer rounded-full will-change-transform lg:h-32 lg:w-32"
                  >
                    <motion.div
                      animate={{ y: [0, -4, 0] }}
                      transition={{
                        duration: 4.5,
                        repeat: Number.POSITIVE_INFINITY,
                        ease: "easeInOut",
                      }}
                      style={{ transformStyle: "preserve-3d" }}
                      className="h-full w-full"
                    >
                      <motion.div
                        animate={
                          isHubHovered
                            ? { rotateY: [0, 360], scale: 1.06 }
                            : { rotateY: 0, scale: 1 }
                        }
                        transition={
                          isHubHovered
                            ? {
                                rotateY: {
                                  duration: 1.3,
                                  repeat: Number.POSITIVE_INFINITY,
                                  ease: "linear",
                                },
                                scale: {
                                  type: "spring",
                                  stiffness: 320,
                                  damping: 22,
                                },
                              }
                            : { type: "spring", stiffness: 220, damping: 22 }
                        }
                        style={{ transformStyle: "preserve-3d" }}
                        className="relative h-full w-full will-change-transform"
                      >
                        {/* Front Side: Robot Orb */}
                        <div
                          style={{ backfaceVisibility: "hidden" }}
                          className="absolute inset-0"
                        >
                          <Image
                            src="/images/robot-orb-hub.png"
                            alt="Robot DAURIVA di dalam bola kaca penyortir rute pengalihan"
                            width={511}
                            height={512}
                            loading="lazy"
                            decoding="async"
                            sizes="(max-width: 768px) 96px, 144px"
                            draggable={false}
                            className="h-full w-full select-none object-contain drop-shadow-[0_14px_24px_rgba(6,78,59,0.22)]"
                          />
                        </div>

                        {/* Back Side: Crystal Glass Orb Backplate With Recycle Core */}
                        <div
                          aria-hidden="true"
                          style={{
                            backfaceVisibility: "hidden",
                            transform: "rotateY(180deg)",
                          }}
                          className="absolute inset-[4%] flex items-center justify-center rounded-full border-2 border-emerald-300/70 bg-gradient-to-br from-white/95 via-emerald-50/95 to-emerald-200/85 shadow-[inset_0_4px_14px_rgba(255,255,255,0.9),0_14px_24px_rgba(6,78,59,0.2)]"
                        >
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0F5132] text-white shadow-inner shadow-emerald-950/30">
                            <Recycle className="h-6 w-6 text-emerald-300" />
                          </div>
                        </div>
                      </motion.div>
                    </motion.div>
                  </motion.div>
                </div>

                {/* FASE 4: Frosted Glassmorphic Studio Olah 3D Card Appearing at Laser Tip */}
                <motion.div
                  style={{
                    opacity: studioCardOpacity,
                    x: studioCardX,
                    scale: studioCardScale,
                  }}
                  className="absolute bottom-3 left-2 z-30 will-change-transform lg:bottom-4 lg:left-4"
                >
                  <Link
                    href="/kreasi"
                    tabIndex={isRouteInteractive ? 0 : -1}
                    onMouseEnter={() =>
                      isRouteInteractive && setActiveRoute("studio")
                    }
                    onMouseLeave={() => setActiveRoute(null)}
                    onFocus={() => isRouteInteractive && setActiveRoute("studio")}
                    onBlur={() => setActiveRoute(null)}
                    style={{
                      opacity:
                        activeRoute !== null && activeRoute !== "studio"
                          ? 0.35
                          : 1,
                      transition: "opacity 200ms ease",
                    }}
                    className="group block w-[162px] rounded-2xl border border-white/80 bg-white/48 p-2.5 shadow-[0_24px_50px_-14px_rgba(6,78,59,0.22),inset_0_1px_1px_rgba(255,255,255,0.88)] backdrop-blur-xl transition-all duration-200 hover:-translate-y-1.5 hover:border-white hover:bg-white/66 hover:shadow-[0_28px_56px_-12px_rgba(16,185,129,0.28)] lg:w-[188px] lg:p-2.5"
                  >
                    <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-emerald-50/80 shadow-inner">
                      <Image
                        src="/images/studio-olah-pet-pot.png"
                        alt="Karya Studio Olah 3D: Pot Hidroponik dari Botol PET"
                        width={512}
                        height={512}
                        loading="lazy"
                        decoding="async"
                        sizes="188px"
                        draggable={false}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="mt-2 px-1 pb-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs font-bold text-zinc-900 lg:text-sm">
                          Studio Olah 3D
                        </p>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 text-emerald-800 opacity-75 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                          aria-hidden="true"
                        />
                      </div>
                      <p className="text-[10.5px] font-medium text-zinc-600 lg:text-[11px]">
                        • Pot Hidroponik PET
                      </p>
                    </div>
                  </Link>
                </motion.div>

                {/* FASE 4: 3 Staggered Interactive Bouncing Map Pins + Red Radar on TPA Piyungan */}
                {BANTUL_MAP_PINS.map((pin, idx) => {
                  const isHighlighted = activeRoute === pin.id;
                  const dimmed = activeRoute !== null && activeRoute !== pin.id;
                  return (
                    <div
                      key={pin.id}
                      onMouseEnter={() =>
                        isRouteInteractive && setActiveRoute(pin.id)
                      }
                      onMouseLeave={() => setActiveRoute(null)}
                      style={{
                        opacity: dimmed ? 0.35 : 1,
                        transition: "opacity 200ms ease",
                      }}
                      className={cn(
                        "group absolute",
                        isHighlighted ? "z-40" : "z-30",
                        pin.positionClass
                      )}
                    >
                      <motion.div
                        style={pinMotionStyles[idx]}
                        className="relative origin-bottom will-change-transform"
                      >
                        {pin.isBlocked && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-1 left-0 -translate-x-1/2 -translate-y-1/2"
                          >
                            <span className="absolute -inset-6 rounded-full border-2 border-rose-500/45 bg-rose-500/15 animate-ping" />
                            <span className="block h-11 w-11 rounded-full border border-rose-400/50 bg-rose-500/20" />
                          </div>
                        )}

                        <div className="pointer-events-none relative -translate-x-1/2 -translate-y-full">
                          <div
                            className={cn(
                              "origin-bottom transition-transform duration-200 group-hover:-translate-y-1.5 group-hover:scale-110",
                              isHighlighted && "-translate-y-1.5 scale-110"
                            )}
                          >
                            <Glossy3DMapPin variant={pin.pinVariant} />
                          </div>
                        </div>

                        <Link
                          href={pin.href}
                          tabIndex={isRouteInteractive ? 0 : -1}
                          onFocus={() =>
                            isRouteInteractive && setActiveRoute(pin.id)
                          }
                          onBlur={() => setActiveRoute(null)}
                          className={cn(
                            "absolute block w-max max-w-[210px] cursor-pointer rounded-xl border border-white/85 bg-white/76 px-2.5 py-1.5 shadow-[0_12px_28px_-8px_rgba(6,78,59,0.2),inset_0_1px_1px_rgba(255,255,255,0.85)] backdrop-blur-lg transition-all duration-200 hover:-translate-y-1 hover:scale-[1.03] hover:bg-white/90 focus:outline-none lg:px-3 lg:py-2",
                            pin.plaqueOffsetClass,
                            pin.hoverBorderClass,
                            isHighlighted &&
                              cn("-translate-y-1 scale-[1.03] bg-white/92", pin.activeRingClass)
                          )}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-[11px] font-bold leading-tight text-zinc-900 lg:text-xs">
                              {pin.title}
                            </span>
                            {pin.isBlocked ? (
                              <AlertTriangle
                                className="h-3.5 w-3.5 shrink-0 text-rose-600"
                                aria-hidden="true"
                              />
                            ) : (
                              <ArrowUpRight
                                className={cn(
                                  "h-3.5 w-3.5 shrink-0 text-zinc-400 opacity-50 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100",
                                  pin.pinVariant === "emerald"
                                    ? "group-hover:text-emerald-700"
                                    : "group-hover:text-amber-600",
                                  isHighlighted && "opacity-100"
                                )}
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <p
                            className={cn(
                              "mt-0.5 text-[10px] font-medium lg:text-[11px]",
                              pin.isBlocked ? "text-rose-700" : "text-zinc-600"
                            )}
                          >
                            {pin.meta}
                          </p>
                        </Link>
                      </motion.div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MOBILE (< 768px) STICKY SCROLLYTELLING STAGE (Shared-Element Morph)   */}
      {/* ===================================================================== */}
      {!shouldReduceMotion && (
        <div className="sticky top-0 flex h-[100dvh] min-h-[100dvh] w-full flex-col overflow-hidden md:hidden">
          {/* Full-Bleed Soft Egg-Green Backdrop Fading In Smoothly Across Phases 2-4 */}
          <motion.div
            aria-hidden="true"
            style={{ opacity: routeBackdropOpacity }}
            className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-b from-[#D2ECE3] via-[#C6E6DC] to-[#BCE0D4]"
          />

          {/* LAYER A: MOBILE HERO COPY + AR DOME (FASE 1 -> FASE 2 DISSOLVE) */}
          <div
            aria-hidden={isRouteInteractive}
            className={cn(
              "absolute inset-0 z-20 flex flex-col justify-center px-4 pt-20 pb-24",
              isRouteInteractive
                ? "pointer-events-none select-none"
                : "pointer-events-auto"
            )}
          >
            <motion.div
              style={{ y: mobileHeroY, opacity: mobileHeroOpacity }}
              className="space-y-4 will-change-transform"
            >
              <div className="inline-flex items-center rounded-full border border-zinc-200/90 bg-white/95 px-3.5 py-1.5 text-[11px] font-semibold text-zinc-700 shadow-xs">
                <span>DAURIVA • Ekosistem Pemilah Sampah Bantul</span>
              </div>

              <h1 className="text-[38px] leading-[1.05] font-extrabold tracking-[-0.035em] text-zinc-900">
                Pilah Sampah
                <br />
                Tanpa{" "}
                <span className="relative isolate inline-block">
                  <span className="relative z-10">Bingung.</span>
                  <svg
                    viewBox="0 0 240 28"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-1 left-0 z-0 h-4 w-full"
                  >
                    <path
                      d="M 4 21 Q 116 4, 210 15"
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="6"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 219 16 Q 227 17, 235 19"
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="6"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>

              <p className="max-w-sm text-sm leading-relaxed text-zinc-600">
                Pindai sampah dengan kamera, pisahkan yang bernilai dari residu,
                dan temukan titik setor terdekat dalam hitungan detik.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Link
                  href="/scan"
                  tabIndex={isRouteInteractive ? -1 : 0}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0F5132] px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-emerald-950/20"
                >
                  <span>Mulai Pindai</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/peta"
                  tabIndex={isRouteInteractive ? -1 : 0}
                  className="inline-flex items-center justify-center rounded-full border border-zinc-200 bg-white px-5 py-2.5 text-xs font-semibold text-zinc-800 shadow-xs"
                >
                  Lihat Peta Setor
                </Link>
              </div>
            </motion.div>

            {/* Mobile Hero AR Dome Zooming & Dissolving Into Shared Hub */}
            <motion.div
              style={{ scale: mobileDomeScale, opacity: mobileDomeOpacity }}
              className="mt-4 flex flex-col items-center will-change-transform"
            >
              <div className="relative w-full max-w-[235px]">
                <Image
                  src="/images/hero-ar-dome.png"
                  alt="Kubah kaca AR DAURIVA dengan robot pemindai dan tiga objek sampah"
                  width={947}
                  height={935}
                  priority
                  fetchPriority="high"
                  sizes="(max-width: 768px) 235px, 430px"
                  className="h-auto w-full object-contain drop-shadow-[0_18px_24px_rgba(6,78,59,0.14)]"
                />
              </div>
              <div className="tabular-metrics -mt-2 inline-flex items-center gap-2 rounded-full border border-zinc-200/80 bg-white/95 px-4 py-1.5 text-[11px] text-zinc-700 shadow-sm">
                <strong className="font-bold text-zinc-900">94%</strong>
                <span>Akurasi</span>
                <span aria-hidden="true" className="text-zinc-300">
                  •
                </span>
                <strong className="font-bold text-zinc-900">1.240 kg</strong>
                <span>Dialihkan</span>
              </div>
            </motion.div>

            {/* 3 Rising Waste Orbs Morphing Upward Into Category Cards */}
            <motion.div
              aria-hidden="true"
              style={{ opacity: orbOpacity, y: mobileOrbY }}
              className="pointer-events-none absolute inset-x-0 top-1/2 flex justify-center gap-12 will-change-transform"
            >
              <CardPrimaryWasteIcon id="studio" className="h-9 w-9" />
              <CardPrimaryWasteIcon id="mitra" className="h-9 w-9" />
              <CardPrimaryWasteIcon id="residu" className="h-9 w-9" />
            </motion.div>
          </div>

          {/* LAYER B: FULL-BLEED MOBILE SECTION 2 ROUTE MAP STAGE (PHASES 2-4) */}
          <div
            aria-hidden={!isRouteInteractive}
            className={cn(
              "absolute inset-0 z-30 flex w-full flex-col justify-between px-4 pt-20 pb-24",
              isRouteInteractive
                ? "pointer-events-auto"
                : "pointer-events-none select-none"
            )}
          >
            {/* Anti-Clipped Header */}
            <motion.div
              style={{ opacity: headerOpacity, y: headerY }}
              className="text-center will-change-transform"
            >
              <h2 className="text-[20px] leading-[1.15] font-extrabold tracking-[-0.025em] text-zinc-950">
                Audit Foto, Olah Jadi Karya,
                <br />
                atau Alihkan ke Mitra Bantul
              </h2>
              <p className="mx-auto mt-1.5 max-w-[320px] text-[11px] leading-snug text-zinc-700">
                Utamakan daur ulang kreatif di rumah &amp; sekolah, lalu arahkan
                sisa terpilah ke Mitra Kompos dan Bank Sampah Bantul.
              </p>
            </motion.div>

            {/* Vertical Flow Container: 3 SVG Curves Behind Cards -> Glass Hub -> 3D Bantul Map */}
            <div className="relative mt-2.5 flex flex-1 flex-col justify-between">
              {/* 3 Vertical Glowing SVG Flow Curves (Emerald, Amber, Crimson) */}
              <motion.svg
                viewBox="0 0 360 440"
                preserveAspectRatio="none"
                aria-hidden="true"
                style={{ opacity: conduitsVisibleOpacity }}
                className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible"
              >
                {/* UPPER CONDUITS: Behind 3 Stacked Cards -> Converging Into Center Hub (180, 256) */}
                {/* Green Emerald Left Curve */}
                <motion.path
                  d="M 56 24 L 56 188 C 56 232, 114 256, 180 256"
                  fill="none"
                  stroke="#10B981"
                  strokeOpacity="0.24"
                  strokeWidth="11"
                  strokeLinecap="round"
                  style={{ pathLength: upperPathLength }}
                />
                <motion.path
                  d="M 56 24 L 56 188 C 56 232, 114 256, 180 256"
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  style={{ pathLength: upperPathLength }}
                />
                <motion.path
                  d="M 56 24 L 56 188 C 56 232, 114 256, 180 256"
                  fill="none"
                  stroke="#ECFDF5"
                  strokeWidth="1.4"
                  strokeDasharray="5 7"
                  strokeLinecap="round"
                  style={{ pathLength: upperPathLength }}
                />

                {/* Amber Gold Center Vertical Track */}
                <motion.path
                  d="M 180 24 L 180 256"
                  fill="none"
                  stroke="#F59E0B"
                  strokeOpacity="0.22"
                  strokeWidth="10"
                  strokeLinecap="round"
                  style={{ pathLength: upperPathLength }}
                />
                <motion.path
                  d="M 180 24 L 180 256"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                  style={{ pathLength: upperPathLength }}
                />

                {/* Crimson Red Right Curve */}
                <motion.path
                  d="M 304 24 L 304 188 C 304 232, 246 256, 180 256"
                  fill="none"
                  stroke="#EF4444"
                  strokeOpacity="0.24"
                  strokeWidth="11"
                  strokeLinecap="round"
                  style={{ pathLength: upperPathLength }}
                />
                <motion.path
                  d="M 304 24 L 304 188 C 304 232, 246 256, 180 256"
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  style={{ pathLength: upperPathLength }}
                />
                <motion.path
                  d="M 304 24 L 304 188 C 304 232, 246 256, 180 256"
                  fill="none"
                  stroke="#FEF2F2"
                  strokeWidth="1.4"
                  strokeDasharray="5 7"
                  strokeLinecap="round"
                  style={{ pathLength: upperPathLength }}
                />

                {/* LOWER CONDUITS: Center Hub (180, 256) -> Fanning Down to 3 Map Pins */}
                <motion.path
                  d="M 180 256 C 122 262, 100 310, 96 374"
                  fill="none"
                  stroke="#10B981"
                  strokeOpacity="0.24"
                  strokeWidth="10"
                  strokeLinecap="round"
                  style={{ pathLength: lowerPathLength }}
                />
                <motion.path
                  d="M 180 256 C 122 262, 100 310, 96 374"
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="4"
                  strokeLinecap="round"
                  style={{ pathLength: lowerPathLength }}
                />
                <motion.path
                  d="M 180 256 C 122 262, 100 310, 96 374"
                  fill="none"
                  stroke="#ECFDF5"
                  strokeWidth="1.4"
                  strokeDasharray="5 7"
                  strokeLinecap="round"
                  style={{ pathLength: lowerPathLength }}
                />

                <motion.path
                  d="M 180 256 L 180 398"
                  fill="none"
                  stroke="#F59E0B"
                  strokeOpacity="0.22"
                  strokeWidth="10"
                  strokeLinecap="round"
                  style={{ pathLength: lowerPathLength }}
                />
                <motion.path
                  d="M 180 256 L 180 398"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                  style={{ pathLength: lowerPathLength }}
                />

                <motion.path
                  d="M 180 256 C 238 262, 260 310, 268 370"
                  fill="none"
                  stroke="#EF4444"
                  strokeOpacity="0.24"
                  strokeWidth="10"
                  strokeLinecap="round"
                  style={{ pathLength: lowerPathLength }}
                />
                <motion.path
                  d="M 180 256 C 238 262, 260 310, 268 370"
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth="4"
                  strokeLinecap="round"
                  style={{ pathLength: lowerPathLength }}
                />
                <motion.path
                  d="M 180 256 C 238 262, 260 310, 268 370"
                  fill="none"
                  stroke="#FEF2F2"
                  strokeWidth="1.4"
                  strokeDasharray="5 7"
                  strokeLinecap="round"
                  style={{ pathLength: lowerPathLength }}
                />
              </motion.svg>

              {/* 3 Stacked Glassmorphism Category Cards (Slim Single-Line Point Pills) */}
              <div className="relative z-10 space-y-2">
                {TOP_AUDIT_CARDS.map((card, idx) => {
                  const yVal =
                    idx === 0
                      ? mobileCard1Y
                      : idx === 1
                        ? mobileCard2Y
                        : mobileCard3Y;
                  const opVal =
                    idx === 0
                      ? card1Opacity
                      : idx === 1
                        ? card2Opacity
                        : card3Opacity;
                  return (
                    <motion.div
                      key={card.id}
                      style={{ opacity: opVal, y: yVal }}
                      className="relative flex items-center justify-between gap-2.5 overflow-hidden rounded-2xl border border-white/85 bg-white/60 px-3.5 py-2.5 shadow-[0_12px_28px_-12px_rgba(6,78,59,0.18),inset_0_1px_1px_rgba(255,255,255,0.9)] backdrop-blur-xl will-change-transform"
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "pointer-events-none absolute inset-x-6 -bottom-3 h-7 rounded-full blur-xl",
                          card.bottomTintClass
                        )}
                      />
                      <CardPrimaryWasteIcon
                        id={card.id}
                        className="relative z-10 h-9 w-9 shrink-0"
                      />
                      <div className="relative z-10 min-w-0 flex-1 space-y-1">
                        <p className="truncate text-[13px] font-bold text-zinc-900">
                          {card.title}
                        </p>
                        <div
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold whitespace-nowrap",
                            card.pillContainerClass
                          )}
                        >
                          <span className={cn("whitespace-nowrap", card.pointsBadgeClass)}>
                            {card.pointsLabel}
                          </span>
                          <span className="truncate opacity-85">
                            • {card.subtitleLabel}
                          </span>
                        </div>
                      </div>
                      <CardSecondaryAccentIcon
                        id={card.id}
                        className="relative z-10 h-8 w-8 shrink-0"
                      />
                    </motion.div>
                  );
                })}
              </div>

              {/* Shared-Element Morphing Glass Mascot Hub (Scale 1 -> 0.55 into Center Circle) */}
              <div
                className="relative z-20 flex justify-center py-1"
                style={{ perspective: "900px" }}
              >
                <motion.div
                  style={{
                    opacity: hubOpacity,
                    y: mobileMascotY,
                    scale: mobileMascotScale,
                    rotateY: hubEntryRotateY,
                    transformStyle: "preserve-3d",
                  }}
                  className="relative h-20 w-20 will-change-transform"
                >
                  <motion.div
                    aria-hidden="true"
                    style={{ opacity: hubGlowOpacity }}
                    className="pointer-events-none absolute -inset-2 rounded-full bg-emerald-400/30 blur-xl"
                  />
                  <div
                    style={{ backfaceVisibility: "hidden" }}
                    className="absolute inset-0"
                  >
                    <Image
                      src="/images/robot-orb-hub.png"
                      alt="Hub Kaca Maskot DAURIVA penyortir rute"
                      width={511}
                      height={512}
                      loading="lazy"
                      decoding="async"
                      sizes="96px"
                      className="h-full w-full object-contain drop-shadow-[0_12px_20px_rgba(6,78,59,0.22)]"
                    />
                  </div>
                </motion.div>
              </div>

              {/* Bottom 3D Bantul Relief Map + Overlaid Mini Studio Olah 3D Card & 3 Glass Pins */}
              <motion.div
                style={{
                  opacity: mapOpacity,
                  scaleX: mapScaleX,
                  scaleY: mapScaleY,
                }}
                className="relative z-10 mt-auto w-full will-change-transform"
              >
                <Image
                  src="/images/bantul-3d-relief-map.png"
                  alt="Peta relief topografi 3D Kabupaten Bantul"
                  width={1219}
                  height={496}
                  loading="lazy"
                  decoding="async"
                  sizes="100vw"
                  className="h-auto w-full object-contain drop-shadow-[0_14px_24px_rgba(6,78,59,0.16)]"
                />

                {/* Mini Glass Studio Olah 3D Card (Bottom-Left) */}
                <motion.div
                  style={{ opacity: studioCardOpacity, scale: studioCardScale }}
                  className="absolute bottom-1 left-0 z-20"
                >
                  <Link
                    href="/kreasi"
                    className="block w-[74px] rounded-xl border border-white/90 bg-white/80 p-1 shadow-lg backdrop-blur-md"
                  >
                    <div className="relative h-12 w-full overflow-hidden rounded-lg bg-emerald-50">
                      <Image
                        src="/images/studio-olah-pet-pot.png"
                        alt="Studio Olah 3D Pot Hidroponik PET"
                        width={256}
                        height={256}
                        loading="lazy"
                        decoding="async"
                        sizes="74px"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <p className="mt-1 truncate text-[8.5px] font-bold text-zinc-900">
                      Studio Olah 3D
                    </p>
                    <p className="truncate text-[7px] text-zinc-600">
                      • Pot PET
                    </p>
                  </Link>
                </motion.div>

                {/* Pin 1: Mitra Kompos Sewon */}
                <motion.div
                  style={{ opacity: pin1Opacity, scale: pin1Scale }}
                  className="absolute top-[42%] left-[21%] z-20"
                >
                  <Link
                    href="/peta?target=tps3r-panggungharjo"
                    className="flex items-center gap-1 rounded-lg border border-white/90 bg-white/82 px-2 py-1 shadow-md backdrop-blur-md"
                  >
                    <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                    <div className="leading-tight">
                      <p className="text-[8.5px] font-bold whitespace-nowrap text-zinc-900">
                        Mitra Kompos Sewon
                      </p>
                      <p className="text-[7.5px] text-zinc-600">• Kuota 82%</p>
                    </div>
                  </Link>
                </motion.div>

                {/* Pin 2: Bank Sampah Gemah Ripah */}
                <motion.div
                  style={{ opacity: pin2Opacity, scale: pin2Scale }}
                  className="absolute bottom-1.5 left-[44%] z-20"
                >
                  <Link
                    href="/peta?target=bs-gemah-ripah"
                    className="flex items-center gap-1 rounded-lg border border-white/90 bg-white/82 px-2 py-1 shadow-md backdrop-blur-md"
                  >
                    <span className="h-2 w-2 shrink-0 rounded-full bg-amber-500" />
                    <div className="leading-tight">
                      <p className="text-[8.5px] font-bold whitespace-nowrap text-zinc-900">
                        Bank Sampah Gemah Ripah
                      </p>
                      <p className="text-[7.5px] text-zinc-600">• Kuota 74%</p>
                    </div>
                  </Link>
                </motion.div>

                {/* Pin 3: TPA Piyungan • Dialihkan */}
                <motion.div
                  style={{ opacity: pin3Opacity, scale: pin3Scale }}
                  className="absolute top-[44%] right-0 z-20"
                >
                  <Link
                    href="/peta?target=tpa-regional-piyungan"
                    className="flex items-center gap-1 rounded-lg border border-rose-200/90 bg-rose-50/90 px-2 py-1 shadow-md backdrop-blur-md"
                  >
                    <span className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center">
                      <span className="absolute inset-0 animate-ping rounded-full bg-rose-400/75" />
                      <span className="relative h-2 w-2 rounded-full bg-rose-600" />
                    </span>
                    <div className="leading-tight">
                      <p className="text-[8.5px] font-bold whitespace-nowrap text-rose-950">
                        TPA Piyungan ⚠
                      </p>
                      <p className="text-[7.5px] font-medium text-rose-700">
                        • Dialihkan
                      </p>
                    </div>
                  </Link>
                </motion.div>
              </motion.div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* REDUCED-MOTION CLEAN VERTICAL FALLBACK                                */}
      {/* ===================================================================== */}
      {shouldReduceMotion && (
        <div className="relative z-10 w-full">
          {/* Clean Hero Stack */}
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 pt-20 pb-12 sm:px-6 md:grid-cols-12 md:gap-12 lg:gap-16">
            <div className="space-y-5 md:col-span-6">
              <div className="inline-flex items-center rounded-full border border-zinc-200/90 bg-white/95 px-4 py-1.5 text-xs font-semibold text-zinc-700 shadow-xs">
                <span>DAURIVA • Ekosistem Pemilah Sampah Bantul</span>
              </div>

              <h1 className="text-4xl leading-[1.08] font-extrabold tracking-[-0.035em] text-zinc-900 sm:text-5xl">
                Pilah Sampah
                <br />
                Tanpa{" "}
                <span className="relative isolate inline-block">
                  <span className="relative z-10">Bingung.</span>
                  <svg
                    viewBox="0 0 240 28"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-1 left-0 z-0 h-4 w-full"
                  >
                    <path
                      d="M 4 21 Q 116 4, 210 15"
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="6"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 219 16 Q 227 17, 235 19"
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="6"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>

              <p className="max-w-lg text-base leading-relaxed text-zinc-600">
                Pindai sampah dengan kamera, pisahkan yang bernilai dari residu,
                dan temukan titik setor terdekat dalam hitungan detik.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/scan"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0F5132] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-950/20"
                >
                  <span>Mulai Pindai</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/peta"
                  className="inline-flex items-center justify-center rounded-full border border-zinc-200 bg-white px-6 py-3 text-sm font-semibold text-zinc-800 shadow-xs"
                >
                  Lihat Peta Setor
                </Link>
              </div>
            </div>

            <div className="flex flex-col items-center md:col-span-6">
              <div className="w-full max-w-[430px]">
                <Image
                  src="/images/hero-ar-dome.png"
                  alt="Kubah kaca AR DAURIVA dengan robot pemindai dan tiga objek sampah"
                  width={947}
                  height={935}
                  priority
                  fetchPriority="high"
                  sizes="(max-width: 768px) 235px, 430px"
                  className="h-auto w-full object-contain drop-shadow-[0_20px_26px_rgba(6,78,59,0.12)]"
                />
              </div>
              <div className="tabular-metrics -mt-3 inline-flex items-center gap-2 rounded-full border border-zinc-200/80 bg-white/95 px-5 py-2 text-xs text-zinc-700 shadow-sm">
                <strong className="font-bold text-zinc-900">94%</strong>
                <span>Akurasi Audit</span>
                <span aria-hidden="true" className="text-zinc-300">
                  •
                </span>
                <strong className="font-bold text-zinc-900">1.240 kg</strong>
                <span>Dialihkan</span>
              </div>
            </div>
          </div>

          {/* Full-Bleed Egg-Green Glassmorphic Route Map Stack */}
          <div className="w-full bg-gradient-to-b from-[#D2ECE3] via-[#C6E6DC] to-[#BCE0D4] px-4 pt-20 pb-24 sm:px-6">
            <div className="mx-auto max-w-6xl space-y-6">
              <div className="text-center">
                <h2 className="text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
                  Audit Foto, Olah Jadi Karya, atau Alihkan ke Mitra Bantul
                </h2>
                <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-zinc-700">
                  Utamakan daur ulang kreatif di rumah &amp; sekolah, lalu
                  arahkan sisa terpilah ke Mitra Kompos dan Bank Sampah Bantul.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
                {TOP_AUDIT_CARDS.map((card) => (
                  <div
                    key={card.id}
                    className="relative flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-white/80 bg-white/55 px-4 py-3.5 shadow-[0_16px_36px_-14px_rgba(6,78,59,0.18),inset_0_1px_1px_rgba(255,255,255,0.88)] backdrop-blur-xl"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "pointer-events-none absolute inset-x-6 -bottom-3 h-8 rounded-full blur-xl",
                        card.bottomTintClass
                      )}
                    />
                    <CardPrimaryWasteIcon
                      id={card.id}
                      className="relative z-10 h-11 w-11 shrink-0"
                    />
                    <div className="relative z-10 min-w-0 flex-1 space-y-1.5">
                      <p className="truncate text-sm font-bold text-zinc-900">
                        {card.title}
                      </p>
                      <div
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap",
                          card.pillContainerClass
                        )}
                      >
                        <span className={cn("whitespace-nowrap", card.pointsBadgeClass)}>
                          {card.pointsLabel}
                        </span>
                        <span className="opacity-85">• {card.subtitleLabel}</span>
                      </div>
                    </div>
                    <CardSecondaryAccentIcon
                      id={card.id}
                      className="relative z-10 h-10 w-10 shrink-0"
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-center">
                <div className="relative h-24 w-24">
                  <Image
                    src="/images/robot-orb-hub.png"
                    alt="Robot DAURIVA penyortir rute"
                    width={511}
                    height={512}
                    loading="lazy"
                    decoding="async"
                    sizes="96px"
                    className="relative h-full w-full object-contain"
                  />
                </div>
              </div>

              <div className="relative overflow-hidden rounded-2xl border border-white/75 bg-white/45 p-3 shadow-xs backdrop-blur-md">
                <Image
                  src="/images/bantul-3d-relief-map.png"
                  alt="Peta relief topografi 3D Kabupaten Bantul"
                  width={1219}
                  height={496}
                  loading="lazy"
                  decoding="async"
                  sizes="100vw"
                  className="h-auto w-full object-contain"
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
                {BANTUL_MAP_PINS.map((pin) => (
                  <Link
                    key={pin.id}
                    href={pin.href}
                    className={cn(
                      "flex items-center justify-between rounded-xl border border-white/85 px-3.5 py-2.5 shadow-xs backdrop-blur-lg transition-all duration-150 hover:-translate-y-0.5",
                      pin.isBlocked
                        ? "bg-rose-50/75 hover:border-rose-300"
                        : "bg-white/72 hover:border-emerald-300"
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <MapPin
                        className={cn(
                          "h-4 w-4 shrink-0",
                          pin.pinVariant === "emerald"
                            ? "text-emerald-600"
                            : pin.pinVariant === "amber"
                              ? "text-amber-600"
                              : "text-rose-600"
                        )}
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-xs font-bold text-zinc-900">
                          {pin.title}
                        </p>
                        <p
                          className={cn(
                            "text-[11px]",
                            pin.isBlocked ? "text-rose-700" : "text-zinc-600"
                          )}
                        >
                          {pin.meta}
                        </p>
                      </div>
                    </div>
                    {pin.isBlocked ? (
                      <AlertTriangle
                        className="h-4 w-4 shrink-0 text-rose-600"
                        aria-hidden="true"
                      />
                    ) : (
                      <ArrowUpRight
                        className="h-4 w-4 shrink-0 text-zinc-500"
                        aria-hidden="true"
                      />
                    )}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
