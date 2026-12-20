"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useRef, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BorderVariant = "subtle" | "aurora" | "conic" | "light" | "neon" | "mouse" | "scan" | "gold" | "aqua";

export type AnimatedBorderProps = {
  children: ReactNode;
  variant?: BorderVariant;
  interactive?: boolean;
  active?: boolean;
  className?: string;
};

export function AnimatedBorder({ children, variant = "subtle", interactive = true, active = true, className }: AnimatedBorderProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  function onMove(e: PointerEvent<HTMLDivElement>) {
    if (variant !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty("--mx", `${e.clientX - r.left}px`);
    ref.current.style.setProperty("--my", `${e.clientY - r.top}px`);
  }

  return (
    <motion.div
      ref={ref}
      onPointerMove={onMove}
      data-active={active ? "true" : "false"}
      data-interactive={interactive ? "true" : "false"}
      whileHover={interactive && !reduce ? { y: -5, scale: 1.01 } : undefined}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
      className={cn(
        "ab relative rounded-card border border-line bg-white shadow-card",
        `ab-${variant}`,
        interactive && "hover:shadow-card-hover",
        className,
      )}
    >
      {children}
    </motion.div>
  );
}