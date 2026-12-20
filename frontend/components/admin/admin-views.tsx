"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CheckCircle2, MessageSquareWarning, Search, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import {
  deleteAdminFeedback, getAdminAnalytics, getAdminOverview, getSystemHealth, listAdminFeedback,
  listAdminUsers, setFeedbackStatus, updateAdminUser,
} from "@/lib/api";
import { useLoad } from "@/lib/use-load";

function Stat({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <Card interactive={false}>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </Card>
  );
}

function Loading() {
  return <p className="text-muted">Loading...</p>;
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function OverviewView() {
  const { data, error, loading } = useLoad(getAdminOverview, "overview");
  if (loading) return <Loading />;
  if (error || !data) return <Notice>{error || "No data."}</Notice>;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total users" value={data.users.total} hint={`${data.users.new_7d} new in 7 days`} />
        <Stat label="Active users" value={data.users.active} hint={`${data.users.admins} admin(s)`} />
        <Stat label="New feedback" value={data.feedback_new} hint="Waiting for review" />
        <Stat label="Reports" value={data.content.reports} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Dreams interpreted" value={data.content.dreams} />
        <Stat label="Palm readings saved" value={data.content.palm} />
        <Stat label="Assistant chats" value={data.content.chats} />
      </div>
    </div>
  );
}

export function UsersView() {
  const [text, setText] = useState("");
  const [applied, setApplied] = useState("");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const { data, error, loading, reload } = useLoad(() => listAdminUsers(applied), applied);

  async function change(id: string, patch: { role?: "user" | "admin"; is_active?: boolean }) {
    setBusy(id);
    setMsg("");
    try {
      await updateAdminUser(id, patch);
      reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Could not update the user.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="space-y-4">
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setApplied(text.trim()); }}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search by name or email"
          aria-label="Search users"
          className="w-full max-w-sm rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-primary"
        />
        <Button type="submit" variant="outline"><Search size={16} />Search</Button>
      </form>
      {msg && <Notice>{msg}</Notice>}
      {loading && <Loading />}
      {error && <Notice>{error}</Notice>}
      {data && data.length === 0 && <EmptyState icon={Search} title="No users found" text="Try a different search." />}
      {data && data.length > 0 && (
        <Card interactive={false} className="overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr><th className="p-3">User</th><th className="p-3">Role</th><th className="p-3">Status</th><th className="p-3">Joined</th><th className="p-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.map((u) => (
                <tr key={u.id}>
                  <td className="p-3"><p className="font-medium text-ink">{u.full_name}</p><p className="text-xs text-muted">{u.email}</p></td>
                  <td className="p-3">{u.role}</td>
                  <td className="p-3">{u.is_active ? "Active" : "Disabled"}</td>
                  <td className="p-3">{fmtDate(u.created_at)}</td>
                  <td className="p-3">
                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="outline" disabled={busy === u.id} onClick={() => change(u.id, { role: u.role === "admin" ? "user" : "admin" })}>
                        {u.role === "admin" ? "Make user" : "Make admin"}
                      </Button>
                      <Button type="button" variant="outline" disabled={busy === u.id} onClick={() => change(u.id, { is_active: !u.is_active })}>
                        {u.is_active ? "Disable" : "Enable"}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

const SERIES = [
  { key: "dreams", label: "Dreams", color: "#7c3aed" },
  { key: "palm", label: "Palm", color: "#06b6d4" },
  { key: "chats", label: "Chats", color: "#f59e0b" },
  { key: "reports", label: "Reports", color: "#10b981" },
  { key: "signups", label: "Sign-ups", color: "#ef4444" },
];

export function AnalyticsView() {
  const { data, error, loading } = useLoad(() => getAdminAnalytics(14), "analytics");
  if (loading) return <Loading />;
  if (error || !data) return <Notice>{error || "No data."}</Notice>;

  const rows = data.days.map((d, i) => {
    const row: Record<string, string | number> = { date: d.slice(5) };
    for (const s of SERIES) row[s.key] = data.series[s.key]?.[i]?.count ?? 0;
    return row;
  });
  const totals = SERIES.map((s) => ({ name: s.label, total: data.totals[s.key] ?? 0, color: s.color }));

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card interactive={false}>
        <h2 className="font-bold text-ink">Activity, last 14 days</h2>
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={rows}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="date" fontSize={12} />
              <YAxis allowDecimals={false} fontSize={12} />
              <Tooltip />
              <Legend />
              {SERIES.map((s) => <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} dot={false} />)}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card interactive={false}>
        <h2 className="font-bold text-ink">All-time totals</h2>
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={totals}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" fontSize={12} />
              <YAxis allowDecimals={false} fontSize={12} />
              <Tooltip />
              <Bar dataKey="total" fill="#7c3aed" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

function uptimeText(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m ${s % 60}s`;
}

export function HealthView() {
  const { data, error, loading, reload } = useLoad(getSystemHealth, "health");
  if (loading) return <Loading />;
  if (error || !data) return <Notice>{error || "No data."}</Notice>;
  return (
    <div className="space-y-4">
      <Card interactive={false}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-bold text-ink">{data.ok ? "Everything looks fine" : "Some checks need attention"}</p>
            <p className="text-sm text-muted">Server running for {uptimeText(data.uptime_seconds)}</p>
          </div>
          <Button type="button" variant="outline" onClick={reload}>Refresh</Button>
        </div>
      </Card>
      <Card interactive={false} className="divide-y divide-line p-0">
        {data.checks.map((c) => (
          <div key={c.name} className="flex items-start gap-3 p-4">
            {c.ok ? <CheckCircle2 className="mt-0.5 text-emerald-600" size={18} /> : <XCircle className="mt-0.5 text-danger" size={18} />}
            <div>
              <p className="font-medium text-ink">{c.name}</p>
              <p className="text-sm text-muted">{c.detail}</p>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

export function FeedbackView() {
  const [filter, setFilter] = useState<"all" | "new" | "reviewed">("all");
  const [msg, setMsg] = useState("");
  const { data, error, loading, reload } = useLoad(() => listAdminFeedback(filter), filter);

  async function run(action: () => Promise<unknown>) {
    setMsg("");
    try {
      await action();
      reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Action failed.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {(["all", "new", "reviewed"] as const).map((f) => (
          <Button key={f} type="button" variant={filter === f ? "primary" : "outline"} onClick={() => setFilter(f)}>
            {f[0].toUpperCase() + f.slice(1)}
          </Button>
        ))}
      </div>
      {msg && <Notice>{msg}</Notice>}
      {loading && <Loading />}
      {error && <Notice>{error}</Notice>}
      {data && data.length === 0 && <EmptyState icon={MessageSquareWarning} title="No feedback" text="Messages from users will appear here." />}
      {data?.map((f) => (
        <Card key={f.id} interactive={false}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span>{f.kind.toUpperCase()} · {f.user_email ?? "deleted user"} · {fmtDate(f.created_at)}</span>
            <span className={f.status === "new" ? "font-semibold text-primary" : ""}>{f.status}</span>
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm text-ink">{f.message}</p>
          <div className="mt-3 flex gap-2">
            <Button type="button" variant="outline" onClick={() => run(() => setFeedbackStatus(f.id, f.status === "new" ? "reviewed" : "new"))}>
              {f.status === "new" ? "Mark reviewed" : "Mark new"}
            </Button>
            <Button type="button" variant="outline" className="border-red-200 text-danger hover:border-danger hover:text-danger" onClick={() => run(() => deleteAdminFeedback(f.id))}>
              Delete
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}