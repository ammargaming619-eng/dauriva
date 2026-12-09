"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { BarChart3, Box, Home, MapPin, ScanLine } from "lucide-react";
import { cn } from "@/lib/utils";

const MOBILE_ITEMS = [
  { href: "/", label: "Beranda", icon: Home, isScan: false },
  { href: "/peta", label: "Peta", icon: MapPin, isScan: false },
  { href: "/scan", label: "Scan AI", icon: ScanLine, isScan: true },
  { href: "/studio", label: "Studio 3D", icon: Box, isScan: false },
  { href: "/dashboard", label: "Dashboard", icon: BarChart3, isScan: false },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi bawah ponsel"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-zinc-200 bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 items-center px-1 py-1">
        {MOBILE_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          if (item.isScan) {
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className="relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1"
              >
                {isActive && (
                  <motion.span
                    layoutId="mobileActiveNavPill"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    className="absolute inset-x-1.5 inset-y-0.5 rounded-2xl bg-emerald-50/80"
                  />
                )}
                <span
                  className={cn(
                    "relative z-10 flex h-9 w-11 items-center justify-center rounded-full transition-transform duration-150 active:scale-95",
                    isActive
                      ? "border border-[#15803D] bg-[#15803D] text-white ring-1 ring-emerald-500/40"
                      : "bg-[#15803D] text-white"
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span
                  className={cn(
                    "relative z-10 text-[10px] font-semibold leading-tight",
                    isActive ? "text-[#15803D]" : "text-zinc-700"
                  )}
                >
                  {item.label}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 transition-colors active:scale-95",
                isActive ? "text-[#15803D]" : "text-zinc-500 hover:text-[#111827]"
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="mobileActiveNavPill"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  className="absolute inset-x-1 inset-y-0.5 rounded-2xl border border-emerald-200/80 bg-emerald-50"
                />
              )}
              <Icon className="relative z-10 h-5 w-5" aria-hidden="true" />
              <span className="relative z-10 truncate text-[10px] font-medium leading-tight">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
