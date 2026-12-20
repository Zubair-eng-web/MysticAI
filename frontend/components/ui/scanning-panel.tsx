import { AnimatedBorder, type AnimatedBorderProps } from "@/components/ui/animated-border";
import { cn } from "@/lib/utils";

export function ScanningPanel({ className, ...rest }: Omit<AnimatedBorderProps, "variant">) {
  return <AnimatedBorder variant="scan" interactive={false} className={cn("p-6", className)} {...rest} />;
}
