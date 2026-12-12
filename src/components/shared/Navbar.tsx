"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Box,
  Image as ImageIcon,
  LayoutDashboard,
  MapPin,
  ScanLine,
} from "lucide-react";
import { useRole } from "@/context/RoleContext";
import { MascotCapsule } from "@/components/shared/MascotCapsule";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/lib/types";

interface NavItem {
  href: string;
  label: string;
  icon: typeof ScanLine;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/scan", label: "Scan AI", icon: ScanLine },
  { href: "/studio", label: "Daur 3D", icon: Box },
  { href: "/pameran", label: "Pameran", icon: ImageIcon },
  { href: "/peta", label: "Peta", icon: MapPin },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
];

export function Navbar() {
  const pathname = usePathname();
  const { role, setRole } = useRole();

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 hidden border-b border-emerald-900/10 bg-white/92 px-6 py-2.5 shadow-2xs backdrop-blur-md md:block">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4">
          <Link
            href="/"
            aria-label="Beranda DAURIVA"
            className="pointer-events-auto inline-flex shrink-0 cursor-pointer items-center gap-2.5 rounded-full px-1 py-1 transition-all duration-150 hover:opacity-85 active:scale-[0.98]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-emerald-900/10 bg-emerald-50/50 shadow-2xs">
              <MascotCapsule size="xs" priority />
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-lg font-extrabold tracking-[-0.04em] text-zinc-900">
                DAURIVA
              </span>
              <span className="mt-0.5 text-[10px] font-medium text-zinc-500">
                Daur • Inovasi • Value
              </span>
            </span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="pointer-events-auto flex items-center gap-1 lg:gap-1.5"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm whitespace-nowrap transition-colors active:scale-[0.98] lg:px-3.5",
                    isActive
                      ? "font-semibold text-emerald-800"
                      : "font-medium text-zinc-600 hover:bg-emerald-50/50 hover:text-zinc-900"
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
                      className="absolute inset-0 rounded-xl border border-emerald-200/80 bg-emerald-50/90"
                    />
                  )}
                  <Icon
                    className={cn(
                      "relative z-10 h-4 w-4 shrink-0",
                      isActive ? "text-emerald-700" : "text-zinc-500"
                    )}
                    aria-hidden="true"
                  />
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="pointer-events-auto flex shrink-0 items-center gap-2.5">
            <RoleSegmentedSwitch
              role={role}
              onSelect={setRole}
              layoutId="desktop-role-pill"
            />
            <Link
              href="/scan"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-zinc-200/90 bg-white px-4 text-sm font-semibold whitespace-nowrap text-zinc-800 shadow-2xs transition-colors duration-150 hover:border-emerald-300 hover:bg-emerald-50/60 hover:text-emerald-900 active:scale-[0.97]"
            >
              <span>Mulai Pindai</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <header className="sticky top-0 z-40 border-b border-emerald-900/10 bg-white/95 px-4 py-2.5 backdrop-blur-md md:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2">
          <Link
            href="/"
            className="flex min-w-0 cursor-pointer items-center gap-2 rounded-full transition-all duration-150 hover:opacity-85 active:scale-[0.98]"
            aria-label="Beranda DAURIVA"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-zinc-200/80 bg-white shadow-2xs">
              <MascotCapsule size="xs" priority />
            </span>
            <span className="flex flex-col leading-none">
              <span className="truncate text-base font-extrabold tracking-[-0.04em] text-zinc-900">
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
