"use client";

import { motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const shouldReduceMotion = useReducedMotion();
  const isLanding = pathname === "/";

  // CRITICAL: Do NOT apply CSS transform (y) on Landing ("/") wrapper because
  // any ancestor transform breaks `position: sticky` and GSAP ScrollTrigger pinning.
  return (
    <motion.div
      key={pathname}
      initial={
        shouldReduceMotion
          ? false
          : isLanding
          ? { opacity: 0.99 }
          : { opacity: 0, y: 8 }
      }
      animate={isLanding ? { opacity: 1 } : { opacity: 1, y: 0 }}
      transition={
        shouldReduceMotion ? { duration: 0 } : { duration: 0.24, ease: "easeOut" }
      }
    >
      {children}
    </motion.div>
  );
}
