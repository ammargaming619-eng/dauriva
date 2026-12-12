"use client";

import type { KreasiArtwork } from "@/lib/types";
import { cn } from "@/lib/utils";

export function CraftArtworkVisual({
  artwork,
  className,
}: {
  artwork: KreasiArtwork;
  className?: string;
}) {
  if (artwork.imageDataUrl) {
    return (
      <div
        className={cn(
          "relative h-full w-full overflow-hidden rounded-xl bg-zinc-100",
          className
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={artwork.imageDataUrl}
          alt={artwork.title}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex h-full w-full items-center justify-center rounded-xl border border-zinc-200/80 bg-[#FAFAFA] p-3",
        className
      )}
    >
      {artwork.presetVariant === "hydroponic" && (
        <svg viewBox="0 0 120 120" className="h-full w-full max-h-28" aria-hidden="true">
          <rect x="34" y="54" width="52" height="50" rx="10" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="2.5" />
          <path d="M 36 82 Q 60 76 84 82 L 84 96 C 84 100 80 102 76 102 L 44 102 C 40 102 36 100 36 96 Z" fill="#BAE6FD" />
          <path d="M 40 54 L 80 54 L 74 70 L 46 70 Z" fill="#4B5563" opacity="0.85" />
          <path d="M 60 54 C 60 36 44 26 36 30 C 38 44 50 48 60 54 Z" fill="#22C55E" stroke="#15803D" strokeWidth="2" />
          <path d="M 60 54 C 60 34 76 22 86 28 C 82 42 70 48 60 54 Z" fill="#4ADE80" stroke="#15803D" strokeWidth="2" />
          <path d="M 60 54 C 58 32 62 18 60 14 C 52 24 54 42 60 54 Z" fill="#16A34A" />
        </svg>
      )}

      {artwork.presetVariant === "organizer" && (
        <svg viewBox="0 0 120 120" className="h-full w-full max-h-28" aria-hidden="true">
          <path d="M 24 44 L 60 28 L 96 44 L 96 88 L 60 102 L 24 88 Z" fill="#FDE68A" stroke="#B45309" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M 24 44 L 60 58 L 96 44 M 60 58 L 60 102" fill="none" stroke="#B45309" strokeWidth="2" />
          <path d="M 42 36 L 78 51" stroke="#D97706" strokeWidth="2.5" />
          <rect x="34" y="24" width="8" height="22" rx="2" fill="#15803D" />
          <rect x="46" y="20" width="8" height="26" rx="2" fill="#D97706" />
        </svg>
      )}

      {artwork.presetVariant === "woven-bag" && (
        <svg viewBox="0 0 120 120" className="h-full w-full max-h-28" aria-hidden="true">
          <path d="M 42 42 C 42 22 78 22 78 42" fill="none" stroke="#15803D" strokeWidth="4.5" strokeLinecap="round" />
          <rect x="28" y="42" width="64" height="58" rx="8" fill="#ECFDF5" stroke="#15803D" strokeWidth="2.5" />
          <g opacity="0.85">
            <rect x="34" y="48" width="16" height="16" rx="2" fill="#22C55E" />
            <rect x="52" y="48" width="16" height="16" rx="2" fill="#F59E0B" />
            <rect x="70" y="48" width="16" height="16" rx="2" fill="#38BDF8" />
            <rect x="34" y="66" width="16" height="16" rx="2" fill="#38BDF8" />
            <rect x="52" y="66" width="16" height="16" rx="2" fill="#22C55E" />
            <rect x="70" y="66" width="16" height="16" rx="2" fill="#F59E0B" />
            <rect x="34" y="84" width="16" height="10" rx="2" fill="#F59E0B" />
            <rect x="52" y="84" width="16" height="10" rx="2" fill="#38BDF8" />
            <rect x="70" y="84" width="16" height="10" rx="2" fill="#22C55E" />
          </g>
        </svg>
      )}

      {artwork.presetVariant === "composter" && (
        <svg viewBox="0 0 120 120" className="h-full w-full max-h-28" aria-hidden="true">
          <rect x="28" y="40" width="64" height="58" rx="10" fill="#ECFDF5" stroke="#15803D" strokeWidth="2.5" />
          <rect x="24" y="32" width="72" height="12" rx="6" fill="#15803D" />
          <circle cx="44" cy="60" r="3.5" fill="#22C55E" />
          <circle cx="60" cy="60" r="3.5" fill="#22C55E" />
          <circle cx="76" cy="60" r="3.5" fill="#22C55E" />
          <path d="M 48 80 C 48 70 60 66 70 70 C 68 82 56 86 48 80 Z" fill="#22C55E" />
        </svg>
      )}

      {(artwork.presetVariant === "glass-lamp" ||
        artwork.presetVariant === "custom") && (
        <svg viewBox="0 0 120 120" className="h-full w-full max-h-28" aria-hidden="true">
          <circle cx="60" cy="68" r="28" fill="#FEF3C7" opacity="0.65" />
          <rect x="52" y="24" width="16" height="10" rx="3" fill="#B45309" />
          <path d="M 52 34 L 68 34 L 78 52 L 78 92 C 78 96 74 100 68 100 L 52 100 C 46 100 42 96 42 92 L 42 52 Z" fill="#ECFDF5" stroke="#15803D" strokeWidth="2.5" />
          <circle cx="56" cy="66" r="3" fill="#F59E0B" />
          <circle cx="65" cy="76" r="3.5" fill="#F59E0B" />
          <circle cx="58" cy="84" r="2.5" fill="#F59E0B" />
        </svg>
      )}
    </div>
  );
}
