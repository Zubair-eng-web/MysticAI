"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { History, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  deleteChatSession,
  deleteDream,
  deletePalmReading,
  deleteReport,
  listHistory,
  type HistoryItem,
} from "@/lib/api";

const FILTERS = [
  { label: "All", kind: "all" },
  { label: "Palm", kind: "palm" },
  { label: "Dream", kind: "dream" },
  { label: "Numerology", kind: "numerology" },
  { label: "Chats", kind: "chat" },
];
const LINKS: Record<string, string> = {
  palm: "/dashboard/palm-ai",
  dream: "/dashboard/dream-ai",
  numerology: "/dashboard/reports",
  chat: "/dashboard/assistant",
};
const LABELS: Record<string, string> = { palm: "Palm", dream: "Dream", numerology: "Numerology", chat: "Chat" };

function errText(e: unknown): string {
  return e instanceof Error ? e.message : "Something went wrong. Please try again.";
}

export function HistoryView() {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [kind, setKind] = useState("all");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      listHistory(kind, query.trim())
        .then((rows) => {
          if (cancelled) return;
          setItems(rows);
          setError("");
          setLoaded(true);
        })
        .catch((e) => {
          if (!cancelled) setError(errText(e));
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [kind, query]);

  async function remove(item: HistoryItem) {
    setError("");
    try {
      if (item.kind === "dream") await deleteDream(item.id);
      else if (item.kind === "palm") await deletePalmReading(item.id);
      else if (item.kind === "chat") await deleteChatSession(item.id);
      else await deleteReport(item.id);
      setItems((prev) => prev.filter((i) => !(i.id === item.id && i.kind === item.kind)));
    } catch (e) {
      setError(errText(e));
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-bold text-ink md:text-3xl">History</h1>
      <p className="mt-1 text-muted">Palm, dream, numerology and conversation history in one place.</p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor="hist-search" className="sr-only">Search history</label>
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input id="hist-search" value={query} maxLength={100} onChange={(e) => setQuery(e.target.value)} placeholder="Search..." className="h-11 w-full rounded-xl border border-line bg-white pl-10 pr-3 text-sm outline-none focus:border-primary" />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter">
          {FILTERS.map((f) => (
            <button key={f.kind} type="button" aria-pressed={kind === f.kind} onClick={() => setKind(f.kind)} className={`rounded-xl border px-3.5 py-2 text-sm transition-colors ${kind === f.kind ? "border-primary bg-lavender text-primary" : "border-line text-muted hover:border-primary"}`}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">{error}</p>}

      <Card interactive={false} className="mt-6">
        {loaded && items.length === 0 ? (
          <EmptyState icon={History} title="Nothing found" text="Your analyses and conversations will be listed here." />
        ) : (
          <ul className="divide-y divide-line">
            {items.map((i) => (
              <li key={`${i.kind}-${i.id}`} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    <span className="mr-2 rounded-full bg-lavender px-2 py-0.5 text-xs font-medium text-primary">{LABELS[i.kind] ?? i.kind}</span>
                    {i.title}
                  </p>
                  {i.subtitle && <p className="mt-0.5 truncate text-xs text-muted">{i.subtitle}</p>}
                  <p className="mt-0.5 text-xs text-muted">{new Date(i.created_at).toLocaleString()}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button href={LINKS[i.kind] ?? "/dashboard"} variant="outline" size="sm">Open</Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => remove(i)} aria-label="Delete item"><Trash2 size={15} /></Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <p className="mt-3 text-xs text-muted">Need a PDF? Go to <Link href="/dashboard/reports" className="text-primary underline">Reports</Link>.</p>
    </div>
  );
}