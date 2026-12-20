import type { ReactNode } from "react";
import { AnimatedBorder, type BorderVariant } from "@/components/ui/animated-border";
import { cn } from "@/lib/utils";

type Props = {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
  variant?: BorderVariant;
};

export function Card({ children, className, interactive = true, variant = "subtle" }: Props) {
  return (
    <AnimatedBorder variant={variant} interactive={interactive} className={cn("p-6", className)}>
      {children}
    </AnimatedBorder>
  );
}
