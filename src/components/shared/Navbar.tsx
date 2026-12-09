"use client";

import { useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { useRole } from "@/context/RoleContext";
import { MascotCapsule } from "@/components/shared/MascotCapsule";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/lib/types";

interface NavItem {
  href: string;
  label: string;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Beranda" },
  { href: "/scan", label: "Scan AI" },
  { href: "/studio", label: "Studio 3D" },
  { href: "/pameran", label: "Pameran" },
  { href: "/peta", label: "Peta" },
  { href: "/dashboard", label: "Dashboard" },
];

export function Navbar() {
  const pathname = usePathname();
  const { role, setRole } = useRole();
  const reducedMotion = Boolean(useReducedMotion());

  const navRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const hasInitializedRef = useRef(false);

  const activeItem = NAV_ITEMS.find((item) =>
    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
  );
  const activeHref = activeItem?.href ?? null;

  const lampX = useMotionValue(0);
  const smoothX = useSpring(lampX, { stiffness: 320, damping: 28 });
  const lampOpacity = useMotionValue(0);

  const bodySpotlight = useMotionTemplate`radial-gradient(220px circle at ${smoothX}px 50%, rgba(16, 185, 129, 0.22), transparent 72%)`;
  const edgeGlow = useMotionTemplate`radial-gradient(150px circle at ${smoothX}px 100%, rgba(16, 185, 129, 0.65), transparent 72%)`;

  const moveLampToHref = useCallback(
    (href: string | null, immediate = false) => {
      if (!href) {
        lampOpacity.set(0);
        return;
      }

      const navEl = navRef.current;
      const linkEl = itemRefs.current[href];
      if (!navEl || !linkEl) return;

      const navRect = navEl.getBoundingClientRect();
      const linkRect = linkEl.getBoundingClientRect();
      const centerX = linkRect.left - navRect.left + linkRect.width / 2;

      if (immediate || reducedMotion) {
        lampX.set(centerX);
        smoothX.jump(centerX);
      } else {
        lampX.set(centerX);
      }

      lampOpacity.set(1);
    },
    [lampX, smoothX, lampOpacity, reducedMotion]
  );

  useEffect(() => {
    moveLampToHref(activeHref, !hasInitializedRef.current);
    if (activeHref) {
      hasInitializedRef.current = true;
    }

    const navEl = navRef.current;
    const handleResize = () => moveLampToHref(activeHref, true);
    window.addEventListener("resize", handleResize);

    let observer: ResizeObserver | undefined;
    if (navEl && typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(handleResize);
      observer.observe(navEl);
    }

    return () => {
      window.removeEventListener("resize", handleResize);
      observer?.disconnect();
    };
  }, [activeHref, moveLampToHref]);

  return (
    <>
      {/* Desktop Header: Tight DAURIVA Brand (Left) + Active Spotlight Capsule (Right) */}
      <header className="fixed inset-x-0 top-0 z-50 hidden border-b border-zinc-200/75 bg-white/92 px-6 py-3 shadow-[0_6px_24px_-12px_rgba(15,23,42,0.08)] backdrop-blur-xl md:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          {/* Tight Brand Cluster on Left */}
          <Link
            href="/"
            aria-label="Beranda DAURIVA"
            onClick={() => moveLampToHref("/")}
            className="pointer-events-auto inline-flex shrink-0 items-center gap-2.5 rounded-full px-1 py-1 transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-emerald-200/80 bg-white/95 shadow-sm shadow-emerald-950/10">
              <MascotCapsule size="xs" priority />
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-lg font-extrabold tracking-[-0.04em] text-[#05241B]">
                DAURIVA
              </span>
              <span className="mt-0.5 text-[10px] font-medium text-zinc-500">
                Daur • Inovasi • Value
              </span>
            </span>
          </Link>

          {/* Docked Emerald Spotlight Capsule */}
          <div className="pointer-events-auto relative">
            {/* Volumetric Downward Emerald Light Cone Docked to Active Item */}
            <motion.div
              aria-hidden="true"
              style={{
                left: smoothX,
                opacity: lampOpacity,
                clipPath: "polygon(30% 0%, 70% 0%, 100% 100%, 0% 100%)",
              }}
              className="pointer-events-none absolute top-full -mt-1 h-28 w-44 -translate-x-1/2 bg-gradient-to-b from-emerald-400/42 via-emerald-300/16 to-transparent blur-md"
            />

            <nav
              ref={navRef}
              aria-label="Navigasi utama"
              className="relative flex items-center gap-2 overflow-hidden rounded-full border border-zinc-200/80 bg-white/92 px-3 py-1.5 shadow-[0_12px_36px_-10px_rgba(6,95,70,0.12)] backdrop-blur-xl"
            >
              {/* Docked Radial Emerald Spotlight Across Nav Body */}
              <motion.div
                aria-hidden="true"
                style={{ background: bodySpotlight, opacity: lampOpacity }}
                className="pointer-events-none absolute inset-0"
              />

              {/* Bottom Luminous Border Highlight */}
              <motion.div
                aria-hidden="true"
                style={{ background: edgeGlow, opacity: lampOpacity }}
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px]"
              />

              {/* Navigation Links with Spring layoutId="nav-active-pill" */}
              <div className="relative z-10 flex items-center gap-0.5 lg:gap-1">
                {NAV_ITEMS.map((item) => {
                  const isActive =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      ref={(el) => {
                        itemRefs.current[item.href] = el;
                      }}
                      onClick={() => moveLampToHref(item.href)}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "relative rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors active:scale-[0.98] lg:px-3.5",
                        isActive
                          ? "font-semibold text-emerald-800"
                          : "text-zinc-600 hover:text-zinc-900"
                      )}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="nav-active-pill"
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 30,
                          }}
                          className="absolute inset-0 rounded-full border-b-2 border-emerald-500 bg-emerald-50/95"
                        />
                      )}
                      <span className="relative z-10">{item.label}</span>
                    </Link>
                  );
                })}
              </div>

              {/* Divider */}
              <span
                aria-hidden="true"
                className="relative z-10 mx-1 h-5 w-px bg-zinc-200/80"
              />

              {/* Right Controls: Role Switcher + Primary Emerald CTA */}
              <div className="relative z-10 flex items-center gap-2">
                <RoleSegmentedSwitch
                  role={role}
                  onSelect={setRole}
                  layoutId="desktop-role-pill"
                />
                <Link
                  href="/scan"
                  onClick={() => moveLampToHref("/scan")}
                  className="inline-flex h-9 items-center justify-center rounded-full bg-[#05241B] px-5 text-sm font-semibold whitespace-nowrap text-white shadow-sm shadow-emerald-950/20 transition-all duration-150 hover:bg-[#0B3B2C] active:scale-[0.97]"
                >
                  Mulai Pindai →
                </Link>
              </div>
            </nav>
          </div>
        </div>
      </header>

      {/* Mobile Compact Header (< md) */}
      <header className="sticky top-0 z-40 border-b border-emerald-200/60 bg-white/95 px-4 py-2.5 backdrop-blur-md md:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2"
            aria-label="Beranda DAURIVA"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-emerald-200/80 bg-emerald-50/60">
              <MascotCapsule size="xs" priority />
            </span>
            <span className="flex flex-col leading-none">
              <span className="truncate text-base font-extrabold tracking-[-0.04em] text-[#05241B]">
                DAURIVA
              </span>
              <span className="mt-0.5 text-[9.5px] font-medium text-zinc-500">
                Daur • Inovasi • Value
              </span>
            </span>
          </Link>

          <RoleSegmentedSwitch
            role={role}
            onSelect={setRole}
            layoutId="mobile-role-pill"
            compact
          />
        </div>
      </header>
    </>
  );
}

interface RoleSegmentedSwitchProps {
  role: UserRole;
  onSelect: (role: UserRole) => void;
  layoutId: string;
  compact?: boolean;
}

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: "warga", label: "Warga" },
  { value: "pengelola", label: "Pengelola" },
];

function RoleSegmentedSwitch({
  role,
  onSelect,
  layoutId,
  compact = false,
}: RoleSegmentedSwitchProps) {
  return (
    <div
      role="group"
      aria-label="Pilih peran pengguna"
      className="inline-flex shrink-0 items-center rounded-full border border-zinc-200 bg-zinc-50/90 p-0.5"
    >
      {ROLE_OPTIONS.map((option) => {
        const selected = role === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onSelect(option.value)}
            aria-pressed={selected}
            className={cn(
              "relative inline-flex cursor-pointer items-center gap-1 rounded-full font-medium transition-all active:scale-[0.97] whitespace-nowrap",
              compact ? "px-2.5 py-1 text-[11px]" : "px-3 py-1 text-xs",
              selected
                ? "font-semibold text-zinc-900"
                : "text-zinc-500 hover:text-zinc-900"
            )}
          >
            {selected && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full border border-zinc-200 bg-white shadow-xs"
              />
            )}
            <span className="relative z-10">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
