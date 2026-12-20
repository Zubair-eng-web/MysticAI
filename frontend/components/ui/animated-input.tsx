import { forwardRef, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const shell = "ab ab-field relative rounded-xl border bg-white transition-colors";

type InputProps = { invalid?: boolean } & InputHTMLAttributes<HTMLInputElement>;

export const AnimatedInput = forwardRef<HTMLInputElement, InputProps>(function AnimatedInput({ invalid, className, ...rest }, ref) {
  return (
    <div className={cn(shell, invalid ? "border-danger" : "border-line")} data-invalid={invalid ? "true" : undefined}>
      <input
        ref={ref}
        className={cn("h-11 w-full rounded-xl bg-transparent px-3.5 text-sm text-ink outline-none placeholder:text-muted/60", className)}
        {...rest}
      />
    </div>
  );
});

type AreaProps = { invalid?: boolean } & TextareaHTMLAttributes<HTMLTextAreaElement>;

export const AnimatedTextarea = forwardRef<HTMLTextAreaElement, AreaProps>(function AnimatedTextarea({ invalid, className, ...rest }, ref) {
  return (
    <div className={cn(shell, invalid ? "border-danger" : "border-line")} data-invalid={invalid ? "true" : undefined}>
      <textarea
        ref={ref}
        className={cn("w-full rounded-xl bg-transparent px-3.5 py-3 text-sm text-ink outline-none placeholder:text-muted/60", className)}
        {...rest}
      />
    </div>
  );
});
