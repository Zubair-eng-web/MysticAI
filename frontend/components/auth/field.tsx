import type { InputHTMLAttributes } from "react";
import type { FieldError } from "react-hook-form";
import { forwardRef } from "react";
import { AnimatedInput } from "@/components/ui/animated-input";

type Props = { label: string; error?: FieldError } & InputHTMLAttributes<HTMLInputElement>;

export const Field = forwardRef<HTMLInputElement, Props>(function Field({ label, error, id, ...rest }, ref) {
  const fieldId = id ?? rest.name;
  return (
    <div>
      <label htmlFor={fieldId} className="mb-1.5 block text-sm font-medium text-ink">{label}</label>
      <AnimatedInput
        ref={ref}
        id={fieldId}
        invalid={!!error}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        {...rest}
      />
      {error && <p id={`${fieldId}-error`} role="alert" className="mt-1 text-xs text-danger">{error.message}</p>}
    </div>
  );
});
