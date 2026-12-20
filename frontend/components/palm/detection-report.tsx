import { Notice } from "@/components/ui/notice";
import type { PalmDetectResult } from "@/lib/palm-detect-types";

const STATUS_STYLE: Record<string, string> = {
  clear: "bg-emerald-50 text-emerald-700",
  faint: "bg-amber-50 text-amber-700",
  unclear: "bg-lavender text-muted",
  unavailable: "bg-lavender text-muted",
  uncertain: "bg-lavender text-muted",
};

function Chip({ status }: { status: string }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STATUS_STYLE[status] ?? STATUS_STYLE.unclear}`}>{status}</span>;
}

export function DetectionReport({ r }: { r: PalmDetectResult }) {
  const it = r.interpretation;
  return (
    <div className="space-y-5">
      <section>
        <h3 className="text-sm font-semibold text-ink">What the computer vision found</h3>
        <ul className="mt-2 space-y-1 text-sm text-muted">
          <li>Hand detected: <span className="font-medium text-ink">{r.hand_detected ? "yes" : "no"}</span>{r.hands_found > 1 ? ` (${r.hands_found} hands in view)` : ""}</li>
          {r.hand && <li>Orientation: <span className="font-medium text-ink">{r.hand.orientation.direction.replace(/_/g, " ")}</span> (tilt {r.hand.orientation.angle_deg} degrees)</li>}
          {r.hand && <li>Landmarks: <span className="font-medium text-ink">{r.hand.landmarks.length}</span> points</li>}
          <li>Image quality: brightness {r.quality.brightness}, sharpness {r.quality.sharpness}{r.quality.issues.length > 0 ? ` (${r.quality.issues.join(", ")})` : ""}</li>
          {r.features && <li>Palm length / width: {r.features.palm_ratio}, finger / palm: {r.features.finger_ratio}</li>}
        </ul>
        {r.guidance && <p role="status" className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">{r.guidance}</p>}
      </section>

      {r.lines.length > 0 && (
        <section>
          <h3 className="text-sm font-semibold text-ink">Palm lines</h3>
          <ul className="mt-2 space-y-2">
            {r.lines.map((l) => (
              <li key={l.key} className="rounded-xl border border-line p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: l.color }} />{l.title}
                  </span>
                  <span className="flex items-center gap-2">
                    {l.confidence !== null && <span className="text-xs text-muted">{Math.round(l.confidence * 100)}%</span>}
                    <Chip status={l.status} />
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted">{l.note}</p>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">Confidence is an evidence score (length, contrast, continuity), not a statistical probability.</p>
        </section>
      )}

      {it && (
        <section>
          <h3 className="text-sm font-semibold text-ink">Traditional palmistry (entertainment only)</h3>
          <p className="mt-2 text-sm font-semibold text-ink">{it.element.title}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {it.element.keywords.map((k) => <span key={k} className="rounded-full bg-lavender px-2 py-0.5 text-xs text-primary">{k}</span>)}
          </div>
          <p className="mt-1.5 text-sm text-muted">{it.element.summary}</p>
          <div className="mt-3 space-y-2">
            {it.traits.map((t) => (
              <div key={t.title}>
                <p className="text-sm font-semibold text-ink">{t.title}</p>
                <p className="text-sm text-muted">{t.text}</p>
              </div>
            ))}
          </div>
          {(it.lines ?? []).length > 0 && (
            <ul className="mt-3 space-y-2">
              {(it.lines ?? []).map((l) => (
                <li key={l.key} className="rounded-xl border border-line p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-ink">{l.title}</span>
                    <Chip status={l.status} />
                  </div>
                  <p className="mt-1 text-sm text-muted">{l.text}</p>
                </li>
              ))}
            </ul>
          )}
          {it.reflection_questions.length > 0 && (
            <div className="mt-3">
              <p className="text-sm font-semibold text-ink">Questions to reflect on</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-muted">
                {it.reflection_questions.map((q) => <li key={q}>{q}</li>)}
              </ul>
            </div>
          )}
        </section>
      )}
      {!it && r.hand_detected && <Notice>The palmistry reading needs a clear, single, open palm in good light. Fix the guidance above and try again.</Notice>}
      <p className="text-xs text-muted">{r.disclaimer}</p>
    </div>
  );
}