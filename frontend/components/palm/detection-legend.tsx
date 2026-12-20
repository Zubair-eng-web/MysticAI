import { DEFAULT_LEGEND, type PalmDetectResult } from "@/lib/palm-detect-types";

const LINE_KEYS = ["heart", "head", "life", "fate"];

export function DetectionLegend({ result }: { result: PalmDetectResult | null }) {
  const items = result?.legend?.length ? result.legend : DEFAULT_LEGEND;
  const found = new Set((result?.lines ?? []).filter((l) => l.status === "clear" || l.status === "faint").map((l) => l.key));
  const fullMode = result?.mode === "full" && result.analysis_ready;
  return (
    <div className="rounded-xl bg-surface p-3">
      <p className="text-xs font-semibold text-ink">Detection legend</p>
      <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-muted">
        {items.map((it) => {
          const isLine = LINE_KEYS.includes(it.key);
          return (
            <li key={it.key} className="flex items-center gap-2">
              <span className="h-3 w-3 shrink-0 rounded-sm border border-line" style={{ backgroundColor: it.color }} />
              <span className="truncate">{it.label}</span>
              {isLine && fullMode && (
                <span className={found.has(it.key) ? "text-emerald-600" : "text-muted/70"}>{found.has(it.key) ? "found" : "not found"}</span>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[11px] text-muted">Dashed lines are faint. Labels appear only for lines that were really detected.</p>
    </div>
  );
}