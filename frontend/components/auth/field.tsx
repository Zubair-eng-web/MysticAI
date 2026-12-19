import type { InputHTMLAttributes } from "react";
import type { FieldError } from "react-hook-form";
import { forwardRef } from "react";

type Props = { label: string; error?: FieldError } & InputHTMLAttributes<HTMLInputElement>;

export const Field = forwardRef<HTMLInputElement, Props>(function Field({ label, error, id, ...rest }, ref) {
  const fieldId = id ?? rest.name;
  return (
    <div>
      <label htmlFor={fieldId} className="mb-1.5 block text-sm font-medium text-ink">{label}</label>
      <input
        ref={ref}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-primary ${error ? "border-danger" : "border-line"}`}
        {...rest}
      />
      {error && <p id={`${fieldId}-error`} role="alert" className="mt-1 text-xs text-danger">{error.message}</p>}
    </div>
  );
});
