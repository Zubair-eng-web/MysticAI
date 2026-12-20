import { AnimatedBorder, type AnimatedBorderProps } from "@/components/ui/animated-border";
import { cn } from "@/lib/utils";

export function GlowPanel({ className, ...rest }: Omit<AnimatedBorderProps, "variant">) {
  return <AnimatedBorder variant="neon" className={cn("p-6", className)} {...rest} />;
}
