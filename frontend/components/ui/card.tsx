"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
};

export function Card({ children, className, interactive = true }: Props) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      whileHover={interactive && !reduce ? { y: -4 } : undefined}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
      className={cn(
        "gradient-border rounded-card border border-line bg-white p-6 shadow-card transition-shadow duration-300",
        interactive && "hover:shadow-card-hover",
        className,
      )}
    >
      {children}
    </motion.div>
  );
}
