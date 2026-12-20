"use client";

import { useState } from "react";
import { PalmView } from "@/components/dashboard/palm-view";
import { PalmStudio } from "@/components/palm/palm-studio";

const TABS = [
  { key: "studio", label: "Detection Studio" },
  { key: "classic", label: "Classic reading and history" },
] as const;

export function PalmTabs() {
  const [tab, setTab] = useState<"studio" | "classic">("studio");
  return (
    <div>
      <div className="mx-auto mb-6 flex max-w-6xl gap-2" role="group" aria-label="Palm AI views">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            aria-pressed={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${tab === t.key ? "border-primary bg-lavender text-primary" : "border-line text-muted hover:border-primary"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "studio" ? <PalmStudio /> : <PalmView />}
    </div>
  );
}