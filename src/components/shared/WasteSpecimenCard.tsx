"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

export type SpecimenVariant = "pet" | "organik" | "residu";

interface WasteSpecimenCardProps {
  variant: SpecimenVariant;
  title: string;
  specCode: string;
  telemetryTag: string;
  active?: boolean;
  className?: string;
}

export function WasteSpecimenCard({
  variant,
  title,
  specCode,
  telemetryTag,
  active = false,
  className,
}: WasteSpecimenCardProps) {
  const cardSurface =
    variant === "organik"
      ? active
        ? "border-emerald-500 bg-gradient-to-br from-emerald-100/90 via-teal-50 to-white ring-2 ring-emerald-500/20 shadow-md shadow-emerald-600/15"
        : "border-emerald-200/90 bg-gradient-to-br from-emerald-50 via-teal-50/80 to-white shadow-[0_10px_26px_-8px_rgba(16,185,129,0.14)] hover:border-emerald-300"
      : variant === "pet"
      ? active
        ? "border-amber-500 bg-gradient-to-br from-amber-100/90 via-orange-50 to-white ring-2 ring-amber-500/20 shadow-md shadow-amber-600/15"
        : "border-amber-200/90 bg-gradient-to-br from-amber-50 via-orange-50/70 to-white shadow-[0_10px_26px_-8px_rgba(217,119,6,0.14)] hover:border-amber-300"
      : active
      ? "border-rose-500 bg-gradient-to-br from-rose-100/90 via-red-50 to-white ring-2 ring-rose-500/20 shadow-md shadow-rose-600/15"
      : "border-rose-200/90 bg-gradient-to-br from-rose-50 via-red-50/60 to-white shadow-[0_10px_26px_-8px_rgba(220,38,38,0.14)] hover:border-rose-300";

  const ledColor =
    variant === "organik"
      ? "bg-emerald-500"
      : variant === "pet"
      ? "bg-amber-500"
      : "bg-rose-500";

  const pillBadgeClass =
    variant === "organik"
      ? "bg-emerald-100/90 text-emerald-800"
      : variant === "pet"
      ? "bg-amber-100/90 text-amber-800"
      : "bg-rose-100/90 text-rose-800";

  return (
    <div
      className={cn(
        "relative flex min-w-0 flex-col justify-between rounded-2xl border p-2.5 text-left transition-all duration-200 sm:p-3",
        cardSurface,
        className
      )}
    >
      {/* Top Spec Pill & Status Dot */}
      <div className="flex items-center justify-between gap-1">
        <span className="truncate font-mono text-[8.5px] font-semibold tracking-wider text-zinc-500 uppercase sm:text-[9.5px]">
          {specCode}
        </span>
        <span
          className={cn("h-2 w-2 shrink-0 rounded-full", ledColor)}
          aria-hidden="true"
        />
      </div>

      {/* Glossy Full-Color 3D-Shaded Vector Specimen */}
      <div className="my-1.5 flex h-13 w-full items-center justify-center sm:h-16">
        <ColorSpecimenVector variant={variant} />
      </div>

      {/* Bottom Title & Solid Soft Pill Telemetry Tag */}
      <div className="min-w-0 border-t border-black/5 pt-2">
        <p className="truncate text-[11px] font-bold text-[#111827] sm:text-xs">
          {title}
        </p>
        <span
          className={cn(
            "tabular-metrics mt-1 inline-block max-w-full truncate rounded-full px-2 py-0.5 font-mono text-[8.5px] font-bold tracking-wider uppercase sm:text-[9.5px]",
            pillBadgeClass
          )}
        >
          {telemetryTag}
        </span>
      </div>
    </div>
  );
}

function ColorSpecimenVector({ variant }: { variant: SpecimenVariant }) {
  const uid = useId().replace(/:/g, "");

  if (variant === "pet") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 96 64"
        className="h-full w-full max-w-[88px] drop-shadow-[0_6px_8px_rgba(14,116,144,0.18)]"
      >
        <defs>
          <linearGradient id={`${uid}-petBody`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0.92" />
            <stop offset="38%" stopColor="#E0F2FE" stopOpacity="0.98" />
            <stop offset="72%" stopColor="#38BDF8" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#0284C7" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id={`${uid}-petCap`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
        </defs>
        <ellipse cx="48" cy="57" rx="17" ry="4" fill="#0EA5E9" fillOpacity="0.18" />
        {/* Glossy PET Bottle Silhouette */}
        <path
          d="M 35 53 L 35 25 L 42 15 L 42 10 L 54 10 L 54 15 L 61 25 L 61 53 Q 48 58 35 53 Z"
          fill={`url(#${uid}-petBody)`}
          stroke="#0284C7"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Specular Vertical Gloss Highlight */}
        <path
          d="M 40 24 L 40 51"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeOpacity="0.82"
        />
        {/* Label Band */}
        <rect x="35.5" y="31" width="25" height="10" rx="2" fill="#0EA5E9" fillOpacity="0.45" />
        <rect x="38" y="34.5" width="12" height="2.5" rx="1.2" fill="#FFFFFF" fillOpacity="0.9" />
        {/* Bottle Cap */}
        <rect x="41" y="5.5" width="14" height="5" rx="2" fill={`url(#${uid}-petCap)`} />
      </svg>
    );
  }

  if (variant === "organik") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 96 64"
        className="h-full w-full max-w-[88px] drop-shadow-[0_6px_8px_rgba(16,185,129,0.2)]"
      >
        <defs>
          <linearGradient id={`${uid}-leafGrad`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="55%" stopColor="#22C55E" />
            <stop offset="100%" stopColor="#84CC16" />
          </linearGradient>
          <linearGradient id={`${uid}-bananaGrad`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>
        <ellipse cx="48" cy="57" rx="22" ry="4" fill="#10B981" fillOpacity="0.18" />
        {/* Lush Shaded Botanical Leaf */}
        <path
          d="M 18 46 C 17 23, 37 9, 64 11 C 62 34, 46 49, 20 48 Z"
          fill={`url(#${uid}-leafGrad)`}
          stroke="#15803D"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <path
          d="M 16 50 C 29 38, 44 26, 59 15"
          fill="none"
          stroke="#ECFDF5"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />
        {/* Golden Banana Peel Accent */}
        <path
          d="M 46 49 C 51 35, 65 28, 79 34 C 72 47, 58 53, 46 49 Z"
          fill={`url(#${uid}-bananaGrad)`}
          stroke="#D97706"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <path
          d="M 52 46 C 58 38, 66 35, 73 37"
          fill="none"
          stroke="#FEF9C3"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 96 64"
      className="h-full w-full max-w-[88px] drop-shadow-[0_6px_8px_rgba(220,38,38,0.18)]"
    >
      <defs>
        <linearGradient id={`${uid}-boxTop`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id={`${uid}-boxLeft`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <linearGradient id={`${uid}-boxRight`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
      </defs>
      <ellipse cx="48" cy="57" rx="22" ry="4" fill="#DC2626" fillOpacity="0.16" />
      {/* 3D Shaded Cardboard Box */}
      <polygon
        points="20,25 48,12 76,25 48,38"
        fill={`url(#${uid}-boxTop)`}
        stroke="#92400E"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <polygon
        points="20,25 48,38 48,54 20,41"
        fill={`url(#${uid}-boxLeft)`}
        stroke="#78350F"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <polygon
        points="48,38 76,25 76,41 48,54"
        fill={`url(#${uid}-boxRight)`}
        stroke="#78350F"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      {/* Vivid Red Oil Contamination Puddle */}
      <ellipse cx="50" cy="25" rx="13" ry="6.2" fill="#EF4444" fillOpacity="0.88" />
      <ellipse cx="47" cy="23.5" rx="5.5" ry="2.2" fill="#FECACA" fillOpacity="0.7" />
      <circle cx="67" cy="15" r="5" fill="#DC2626" />
      <path d="M 65 13 L 69 17 M 69 13 L 65 17" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
