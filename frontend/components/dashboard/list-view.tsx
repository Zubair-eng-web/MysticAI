"use client";

import { useState } from "react";
import { Bell, FileText, History, Search, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

const icons: Record<"reports" | "history" | "notifications", LucideIcon> = {
  reports: FileText,
  history: History,
  notifications: Bell,
};

type Props = {
  title: string;
  description: string;
  icon: keyof typeof icons;
  emptyTitle: string;
  emptyText: string;
  filters?: string[];
};

export function ListView({ title, description, icon, emptyTitle, emptyText, filters }: Props) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(filters?.[0] ?? "");
  const Icon = icons[icon];

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-bold text-ink md:text-3xl">{title}</h1>
      <p className="mt-1 text-muted">{description}</p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor="search" className="sr-only">Search</label>
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input id="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search..." className="h-11 w-full rounded-xl border border-line bg-white pl-10 pr-3 text-sm outline-none focus:border-primary" />
        </div>
        {filters && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter">
            {filters.map((f) => (
              <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={`rounded-xl border px-3.5 py-2 text-sm transition-colors ${filter === f ? "border-primary bg-lavender text-primary" : "border-line text-muted hover:border-primary"}`}>
                {f}
              </button>
            ))}
          </div>
        )}
      </div>

      <Card interactive={false} className="mt-6">
        <EmptyState icon={Icon} title={emptyTitle} text={emptyText} />
      </Card>
    </div>
  );
}
