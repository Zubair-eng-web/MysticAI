import type { LucideIcon } from "lucide-react";

export function EmptyState({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface px-6 py-10 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-lavender text-primary">
        <Icon size={22} />
      </span>
      <p className="mt-3 font-semibold text-ink">{title}</p>
      <p className="mt-1 max-w-xs text-sm text-muted">{text}</p>
    </div>
  );
}
