"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { sendFeedback } from "@/lib/api";

export function FeedbackCard() {
  const [kind, setKind] = useState<"bug" | "idea" | "other">("idea");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      await sendFeedback(kind, message.trim());
      setMessage("");
      setNotice("Thank you! Your feedback was sent.");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Could not send feedback.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card interactive={false}>
      <h2 className="font-bold text-ink">Send feedback</h2>
      <p className="mt-1 text-sm text-muted">Found a bug or have an idea? Tell us (5 to 2000 characters).</p>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <select value={kind} onChange={(e) => setKind(e.target.value as "bug" | "idea" | "other")} aria-label="Feedback type" className="rounded-lg border border-line px-3 py-2 text-sm">
          <option value="idea">Idea</option>
          <option value="bug">Bug</option>
          <option value="other">Other</option>
        </select>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={4}
          maxLength={2000}
          aria-label="Feedback message"
          className="w-full rounded-lg border border-line p-3 text-sm outline-none focus:border-primary"
        />
        <Button type="submit" disabled={busy || message.trim().length < 5}><Send size={16} />Send</Button>
      </form>
      {notice && <div className="mt-3"><Notice>{notice}</Notice></div>}
    </Card>
  );
}