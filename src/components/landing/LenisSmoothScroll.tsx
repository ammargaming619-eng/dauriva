"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let activeLenis: Lenis | null = null;

/**
 * Smoothly scrolls to a target element by ID via the active Lenis instance,
 * falling back to native scrollIntoView if reduced motion is enabled.
 */
export function scrollToSection(targetId: string, offset = -96): void {
  if (typeof window === "undefined") return;
  const el = document.getElementById(targetId);
  if (!el) return;

  const prefersReduced = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (activeLenis && !prefersReduced) {
    activeLenis.scrollTo(el, { offset, duration: 1.25 });
    return;
  }

  el.scrollIntoView({
    behavior: prefersReduced ? "auto" : "smooth",
    block: "start",
  });
}

/**
 * Smoothly scrolls to a numeric vertical document offset via Lenis if active,
 * falling back to native window.scrollTo when reduced motion is preferred.
 */
export function scrollToPosition(targetY: number): void {
  if (typeof window === "undefined") return;

  const prefersReduced = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (activeLenis && !prefersReduced) {
    activeLenis.scrollTo(targetY, { duration: 1.05 });
    return;
  }

  window.scrollTo({
    top: targetY,
    behavior: prefersReduced ? "auto" : "smooth",
  });
}

export function LenisSmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    activeLenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      activeLenis = null;
      gsap.ticker.remove(onTick);
      lenis.destroy();
    };
  }, []);

  return null;
}
