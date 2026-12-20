import { AnimatedBorder, type AnimatedBorderProps } from "@/components/ui/animated-border";
import { cn } from "@/lib/utils";

export function AuroraCard({ className, ...rest }: Omit<AnimatedBorderProps, "variant">) {
  return <AnimatedBorder variant="aurora" className={cn("p-6", className)} {...rest} />;
}
