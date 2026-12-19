"use client";

import { useState } from "react";
import { Info, MessageCircle, Plus, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

const suggestions = [
  "Explain how my Life Path number is calculated",
  "What do recurring dreams usually mean?",
  "How does Palm AI decide what it can detect?",
];

export function AssistantView() {
  const [text, setText] = useState("");
  const [notice, setNotice] = useState("");

  function send() {
    if (!text.trim()) return;
    setNotice("The assistant is not connected yet. It will be added in Phase 9.");
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-9rem)] max-w-4xl flex-col">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink md:text-3xl">Assistant</h1>
          <p className="mt-1 text-muted">Ask about your reports or how MysticAI works.</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => { setText(""); setNotice(""); }}><Plus size={15} />New chat</Button>
      </div>

      <div className="mt-6 flex-1 overflow-y-auto rounded-card border border-line bg-surface p-5">
        <EmptyState icon={MessageCircle} title="Start a conversation" text="Pick a suggestion below or type your own question." />
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {suggestions.map((s) => (
            <button key={s} type="button" onClick={() => setText(s)} className="rounded-full border border-line bg-white px-3.5 py-1.5 text-sm text-ink transition-colors hover:border-primary hover:text-primary">
              {s}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <p role="status" className="mt-3 flex items-start gap-2 rounded-lg bg-lavender px-3 py-2 text-sm text-primary">
          <Info size={16} className="mt-0.5 shrink-0" />{notice}
        </p>
      )}

      <div className="mt-3 flex gap-2">
        <label htmlFor="chat" className="sr-only">Message</label>
        <input
          id="chat"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") send(); }}
          placeholder="Ask MysticAI..."
          className="h-12 flex-1 rounded-xl border border-line bg-white px-4 text-sm outline-none focus:border-primary"
        />
        <Button type="button" onClick={send} className="h-12" aria-label="Send message"><Send size={16} /></Button>
      </div>
    </div>
  );
}
