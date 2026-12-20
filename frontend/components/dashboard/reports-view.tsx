"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, FileText, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import {
  createNumerologyReport,
  createReportFrom,
  deleteReport,
  downloadReportPdf,
  listDreams,
  listPalmReadings,
  listReports,
  type DreamResult,
  type PalmReading,
  type ReportItem,
} from "@/lib/api";

type Source = "numerology" | "dream" | "palm";

const SOURCES: { key: Source; label: string }[] = [
  { key: "numerology", label: "Numerology" },
  { key: "dream", label: "From a dream" },
  { key: "palm", label: "From a palm reading" },
];
const FILTERS = ["All", "Palm", "Dream", "Numerology"];
const inputClass = "h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none focus:border-primary";

function errText(e: unknown): string {
  return e instanceof Error ? e.message : "Something went wrong. Please try again.";
}

export function ReportsView() {
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [dreams, setDreams] = useState<DreamResult[]>([]);
  const [readings, setReadings] = useState<PalmReading[]>([]);
  const [source, setSource] = useState<Source>("numerology");
  const [name, setName] = useState("");
  const [birth, setBirth] = useState("");
  const [dreamId, setDreamId] = useState("");
  const [palmId, setPalmId] = useState("");
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");

  useEffect(() => {
    listReports().then(setReports).catch(() => undefined);
    listDreams().then(setDreams).catch(() => undefined);
    listPalmReadings().then(setReadings).catch(() => undefined);
  }, []);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reports.filter((r) => (filter === "All" || r.kind === filter.toLowerCase()) && (!q || r.title.toLowerCase().includes(q)));
  }, [reports, query, filter]);

  async function create() {
    setError("");
    setCreating(true);
    try {
      let report: ReportItem;
      if (source === "numerology") {
        if (name.trim().length < 2 || !birth) throw new Error("Enter your full name (English letters) and date of birth.");
        report = await createNumerologyReport(name.trim(), birth);
      } else if (source === "dream") {
        if (!dreamId) throw new Error("Choose a dream first.");
        report = await createReportFrom("dream", dreamId);
      } else {
        if (!palmId) throw new Error("Choose a palm reading first.");
        report = await createReportFrom("palm", palmId);
      }
      setReports((prev) => [report, ...prev]);
      window.dispatchEvent(new Event("mysticai:notifications"));
    } catch (e) {
      setError(errText(e));
    } finally {
      setCreating(false);
    }
  }

  async function download(r: ReportItem) {
    setError("");
    setBusyId(r.id);
    try {
      const blob = await downloadReportPdf(r.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `mysticai-${r.kind}-report.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(errText(e));
    } finally {
      setBusyId("");
    }
  }

  async function remove(id: string) {
    setError("");
    try {
      await deleteReport(id);
      setReports((prev) => prev.filter((r) => r.id !== id));
    } catch (e) {
      setError(errText(e));
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-bold text-ink md:text-3xl">Reports</h1>
      <p className="mt-1 text-muted">Save your results as reports and download them as PDF.</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <Card interactive={false} className="lg:col-span-2 lg:self-start">
          <h2 className="font-bold text-ink">Create a report</h2>
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Report source">
            {SOURCES.map((s) => (
              <button
                key={s.key}
                type="button"
                aria-pressed={source === s.key}
                onClick={() => { setSource(s.key); setError(""); }}
                className={`rounded-xl border px-3 py-2 text-sm transition-colors ${source === s.key ? "border-primary bg-lavender text-primary" : "border-line text-muted hover:border-primary"}`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="mt-4 space-y-4">
            {source === "numerology" && (
              <>
                <div>
                  <label htmlFor="rep-name" className="mb-1.5 block text-sm font-medium text-ink">Full name</label>
                  <input id="rep-name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="rep-birth" className="mb-1.5 block text-sm font-medium text-ink">Date of birth</label>
                  <input id="rep-birth" type="date" value={birth} onChange={(e) => setBirth(e.target.value)} className={inputClass} />
                </div>
              </>
            )}
            {source === "dream" && (
              <div>
                <label htmlFor="rep-dream" className="mb-1.5 block text-sm font-medium text-ink">Dream</label>
                <select id="rep-dream" value={dreamId} onChange={(e) => setDreamId(e.target.value)} className={inputClass}>
                  <option value="">{dreams.length ? "Choose a dream" : "No saved dreams yet"}</option>
                  {dreams.map((d) => <option key={d.id} value={d.id}>{d.title} ({d.dream_date})</option>)}
                </select>
              </div>
            )}
            {source === "palm" && (
              <div>
                <label htmlFor="rep-palm" className="mb-1.5 block text-sm font-medium text-ink">Palm reading</label>
                <select id="rep-palm" value={palmId} onChange={(e) => setPalmId(e.target.value)} className={inputClass}>
                  <option value="">{readings.length ? "Choose a reading" : "No saved readings yet"}</option>
                  {readings.map((r) => (
                    <option key={r.id} value={r.id}>{r.result.element.title} - {r.hand_side} hand ({new Date(r.created_at).toLocaleDateString()})</option>
                  ))}
                </select>
              </div>
            )}
            <Notice>PDF reports support English and Roman Urdu. Urdu or Sindhi script may show as question marks in the PDF.</Notice>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">{error}</p>}
            <Button type="button" onClick={create} disabled={creating} className="w-full">
              <Plus size={16} />{creating ? "Creating..." : "Create report"}
            </Button>
          </div>
        </Card>

        <div className="lg:col-span-3">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <label htmlFor="rep-search" className="sr-only">Search reports</label>
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input id="rep-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search..." className="h-11 w-full rounded-xl border border-line bg-white pl-10 pr-3 text-sm outline-none focus:border-primary" />
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter">
              {FILTERS.map((f) => (
                <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={`rounded-xl border px-3.5 py-2 text-sm transition-colors ${filter === f ? "border-primary bg-lavender text-primary" : "border-line text-muted hover:border-primary"}`}>
                  {f}
                </button>
              ))}
            </div>
          </div>

          <Card interactive={false} className="mt-4">
            {shown.length === 0 ? (
              <EmptyState icon={FileText} title="No reports yet" text="Create a report from the form and it will be listed here." />
            ) : (
              <ul className="divide-y divide-line">
                {shown.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{r.title}</p>
                      <p className="truncate text-xs text-muted">
                        <span className="capitalize">{r.kind}</span> - {r.content.subtitle || new Date(r.created_at).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Button type="button" variant="outline" size="sm" disabled={busyId === r.id} onClick={() => download(r)}>
                        <Download size={15} />{busyId === r.id ? "..." : "PDF"}
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => remove(r.id)} aria-label="Delete report"><Trash2 size={15} /></Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}