"use client";

import { useEffect, useState } from "react";
import { useMotionValue, useReducedMotion, useSpring } from "framer-motion";

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  suffix?: string;
  className?: string;
}

export function AnimatedNumber({
  value,
  decimals = 0,
  suffix = "",
  className,
}: AnimatedNumberProps) {
  const shouldReduceMotion = Boolean(useReducedMotion());
  const motionValue = useMotionValue(value);
  const springValue = useSpring(motionValue, {
    stiffness: 110,
    damping: 22,
    mass: 0.8,
  });
  const [displayValue, setDisplayValue] = useState<number>(value);

  useEffect(() => {
    motionValue.set(value);
  }, [motionValue, value]);

  useEffect(() => {
    if (shouldReduceMotion) return;
    const unsubscribe = springValue.on("change", (latest) => {
      setDisplayValue(latest);
    });
    return () => {
      unsubscribe();
    };
  }, [shouldReduceMotion, springValue]);

  const numericShown = shouldReduceMotion ? value : displayValue;
  const rounded =
    decimals > 0
      ? Number(numericShown.toFixed(decimals))
      : Math.round(numericShown);

  const formatted = new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(rounded);

  return (
    <span className={className}>
      {formatted}
      {suffix}
    </span>
  );
}
