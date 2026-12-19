import { Info } from "lucide-react";

export function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="flex items-start gap-2 rounded-lg bg-lavender px-3 py-2 text-sm text-primary">
      <Info size={16} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}
