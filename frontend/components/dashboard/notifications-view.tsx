"use client";

import { useEffect, useState } from "react";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  deleteNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationItem,
} from "@/lib/api";

function errText(e: unknown): string {
  return e instanceof Error ? e.message : "Something went wrong. Please try again.";
}

function ping() {
  window.dispatchEvent(new Event("mysticai:notifications"));
}

export function NotificationsView() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState<"All" | "Unread">("All");
  const [error, setError] = useState("");

  useEffect(() => {
    listNotifications()
      .then((rows) => {
        setItems(rows);
        setLoaded(true);
      })
      .catch((e) => setError(errText(e)));
  }, []);

  const shown = filter === "Unread" ? items.filter((n) => !n.is_read) : items;
  const unread = items.filter((n) => !n.is_read).length;

  async function open(n: NotificationItem) {
    if (n.is_read) return;
    try {
      const updated = await markNotificationRead(n.id);
      setItems((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      ping();
    } catch (e) {
      setError(errText(e));
    }
  }

  async function readAll() {
    try {
      await markAllNotificationsRead();
      setItems((prev) => prev.map((x) => ({ ...x, is_read: true })));
      ping();
    } catch (e) {
      setError(errText(e));
    }
  }

  async function remove(id: string) {
    try {
      await deleteNotification(id);
      setItems((prev) => prev.filter((x) => x.id !== id));
      ping();
    } catch (e) {
      setError(errText(e));
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink md:text-3xl">Notifications</h1>
          <p className="mt-1 text-muted">Updates about your analyses and reports.</p>
        </div>
        <Button type="button" variant="outline" size="sm" disabled={unread === 0} onClick={readAll}><CheckCheck size={15} />Mark all read</Button>
      </div>

      <div className="mt-6 flex gap-2" role="group" aria-label="Filter">
        {(["All", "Unread"] as const).map((f) => (
          <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={`rounded-xl border px-3.5 py-2 text-sm transition-colors ${filter === f ? "border-primary bg-lavender text-primary" : "border-line text-muted hover:border-primary"}`}>
            {f}{f === "Unread" && unread > 0 ? ` (${unread})` : ""}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">{error}</p>}

      <Card interactive={false} className="mt-6">
        {loaded && shown.length === 0 ? (
          <EmptyState icon={Bell} title="No notifications" text="You are all caught up." />
        ) : (
          <ul className="divide-y divide-line">
            {shown.map((n) => (
              <li key={n.id} className="flex items-center justify-between gap-3 py-3">
                <button type="button" onClick={() => open(n)} className="flex min-w-0 flex-1 items-start gap-3 text-left">
                  <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${n.is_read ? "bg-line" : "bg-primary"}`} aria-label={n.is_read ? "Read" : "Unread"} />
                  <span className="min-w-0">
                    <span className={`block truncate text-sm ${n.is_read ? "text-muted" : "font-semibold text-ink"}`}>{n.title}</span>
                    {n.body && <span className="block truncate text-xs text-muted">{n.body}</span>}
                    <span className="block text-xs text-muted">{new Date(n.created_at).toLocaleString()}</span>
                  </span>
                </button>
                <Button type="button" variant="outline" size="sm" onClick={() => remove(n.id)} aria-label="Delete notification"><Trash2 size={15} /></Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}