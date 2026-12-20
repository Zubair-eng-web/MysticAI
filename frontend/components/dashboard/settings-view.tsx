"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { FeedbackCard } from "@/components/dashboard/feedback-card";

type Toggle = { id: string; label: string; text: string };

const toggles: Toggle[] = [
  { id: "notif", label: "In-app notifications", text: "Get notified when an analysis or report is ready." },
  { id: "memory", label: "Let the assistant use my saved reports", text: "Off by default. The assistant only reads your reports when this is on." },
  { id: "tips", label: "Daily reflection", text: "Show a reflection prompt on your dashboard." },
];

export function SettingsView() {
  const [values, setValues] = useState<Record<string, boolean>>({ notif: true, memory: false, tips: true });
  const [notice, setNotice] = useState("");

  function flip(id: string) {
    setValues((v) => ({ ...v, [id]: !v[id] }));
    setNotice("Backend is not connected yet. These preferences are not saved and reset when you leave this page.");
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink md:text-3xl">Settings</h1>
        <p className="mt-1 text-muted">Control notifications and how your data is used.</p>
      </div>
      <Card interactive={false} className="divide-y divide-line p-0">
        {toggles.map((t) => (
          <div key={t.id} className="flex items-center justify-between gap-4 p-5">
            <div>
              <p className="font-medium text-ink" id={`${t.id}-label`}>{t.label}</p>
              <p className="mt-0.5 text-sm text-muted">{t.text}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={values[t.id]}
              aria-labelledby={`${t.id}-label`}
              onClick={() => flip(t.id)}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${values[t.id] ? "bg-primary" : "bg-line"}`}
            >
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${values[t.id] ? "left-[22px]" : "left-0.5"}`} />
            </button>
          </div>
        ))}
      </Card>
      {notice && <Notice>{notice}</Notice>}
      <FeedbackCard />
    </div>
  );
}
