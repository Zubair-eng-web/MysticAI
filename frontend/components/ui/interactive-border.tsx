import { AnimatedBorder, type AnimatedBorderProps } from "@/components/ui/animated-border";
import { cn } from "@/lib/utils";

export function InteractiveBorder({ className, ...rest }: Omit<AnimatedBorderProps, "variant">) {
  return <AnimatedBorder variant="mouse" className={cn("p-6", className)} {...rest} />;
}
