import { Info } from "lucide-react";

export function ComingSoon({ title, description, phase }: { title: string; description: string; phase: string }) {
  return (
    <div>
      <h1 className="text-2xl font-bold text-ink">{title}</h1>
      <p className="mt-1 text-muted">{description}</p>
      <div className="mt-8 flex items-start gap-3 rounded-card border border-line bg-surface p-5 text-sm text-muted">
        <Info size={18} className="mt-0.5 shrink-0 text-primary" />
        <p>This module is not built yet. It is planned for {phase}. No data is shown here until the backend is connected.</p>
      </div>
    </div>
  );
}
