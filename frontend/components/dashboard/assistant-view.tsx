"use client";

import { useEffect, useRef, useState } from "react";
import { History, MessageCircle, Plus, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import {
  deleteChatSession,
  getChatSession,
  listChatSessions,
  sendChatMessage,
  type ChatMessage,
  type ChatSessionInfo,
} from "@/lib/api";

const suggestions = [
  "Explain how my Life Path number is calculated",
  "Summarize my latest dreams",
  "What did my last palm reading say?",
  "What do recurring dreams usually mean?",
];

function errText(e: unknown): string {
  return e instanceof Error ? e.message : "Something went wrong. Please try again.";
}

export function AssistantView() {
  const [sessions, setSessions] = useState<ChatSessionInfo[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listChatSessions().then(setSessions).catch(() => undefined);
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  function newChat() {
    setActiveId(null);
    setMessages([]);
    setText("");
    setError("");
    setShowHistory(false);
  }

  async function openSession(id: string) {
    setError("");
    try {
      const s = await getChatSession(id);
      setActiveId(s.id);
      setMessages(s.messages);
      setShowHistory(false);
    } catch (e) {
      setError(errText(e));
    }
  }

  async function removeSession(id: string) {
    try {
      await deleteChatSession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (activeId === id) newChat();
    } catch (e) {
      setError(errText(e));
    }
  }

  async function send() {
    const content = text.trim();
    if (!content || sending) return;
    setSending(true);
    setError("");
    setText("");
    const temp: ChatMessage = { id: `tmp-${Date.now()}`, role: "user", content, created_at: new Date().toISOString() };
    setMessages((prev) => [...prev, temp]);
    try {
      const r = await sendChatMessage(content, activeId);
      setActiveId(r.session_id);
      setMessages((prev) => [...prev.filter((m) => m.id !== temp.id), r.user_message, r.assistant_message]);
      const info: ChatSessionInfo = {
        id: r.session_id,
        title: r.title,
        created_at: r.user_message.created_at,
        updated_at: r.assistant_message.created_at,
      };
      setSessions((prev) => [info, ...prev.filter((s) => s.id !== r.session_id)]);
    } catch (e) {
      setMessages((prev) => prev.filter((m) => m.id !== temp.id));
      setText(content);
      setError(errText(e));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-9rem)] max-w-5xl flex-col">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-ink md:text-3xl">Assistant</h1>
          <p className="mt-1 text-muted">Ask about your dreams, palm readings or how MysticAI works.</p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" className="lg:hidden" onClick={() => setShowHistory((v) => !v)}><History size={15} />History</Button>
          <Button type="button" variant="outline" size="sm" onClick={newChat}><Plus size={15} />New chat</Button>
        </div>
      </div>

      <div className="mt-6 flex min-h-0 flex-1 gap-4">
        <aside className={`${showHistory ? "flex" : "hidden"} w-full shrink-0 flex-col overflow-y-auto rounded-card border border-line bg-white p-3 lg:flex lg:w-64`}>
          <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wide text-muted">Previous chats</p>
          {sessions.length === 0 ? (
            <p className="px-2 text-sm text-muted">No saved chats yet.</p>
          ) : (
            <ul className="space-y-1">
              {sessions.map((s) => (
                <li key={s.id} className={`flex items-center gap-1 rounded-lg ${s.id === activeId ? "bg-lavender" : "hover:bg-surface"}`}>
                  <button type="button" onClick={() => openSession(s.id)} className="min-w-0 flex-1 truncate px-2 py-2 text-left text-sm text-ink">{s.title}</button>
                  <button type="button" onClick={() => removeSession(s.id)} aria-label="Delete chat" className="p-2 text-muted hover:text-danger"><Trash2 size={14} /></button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section className={`${showHistory ? "hidden" : "flex"} min-w-0 flex-1 flex-col lg:flex`}>
          <div className="flex-1 overflow-y-auto rounded-card border border-line bg-surface p-5">
            {messages.length === 0 ? (
              <>
                <EmptyState icon={MessageCircle} title="Start a conversation" text="Pick a suggestion below or type your own question." />
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {suggestions.map((s) => (
                    <button key={s} type="button" onClick={() => setText(s)} className="rounded-full border border-line bg-white px-3.5 py-1.5 text-sm text-ink transition-colors hover:border-primary hover:text-primary">
                      {s}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="space-y-3">
                {messages.map((m) => (
                  <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm ${m.role === "user" ? "bg-primary text-white" : "border border-line bg-white text-ink"}`}>
                      {m.content}
                    </div>
                  </div>
                ))}
                {sending && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl border border-line bg-white px-4 py-2.5 text-sm text-muted">MysticAI is thinking...</div>
                  </div>
                )}
                <div ref={endRef} />
              </div>
            )}
          </div>

          {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">{error}</p>}

          <div className="mt-3 flex gap-2">
            <label htmlFor="chat" className="sr-only">Message</label>
            <input
              id="chat"
              value={text}
              maxLength={1500}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") send(); }}
              placeholder="Ask MysticAI..."
              className="h-12 flex-1 rounded-xl border border-line bg-white px-4 text-sm outline-none focus:border-primary"
            />
            <Button type="button" onClick={send} disabled={sending || !text.trim()} className="h-12" aria-label="Send message"><Send size={16} /></Button>
          </div>
          <div className="mt-3">
            <Notice>Your messages are sent to Google Gemini. Answers are for entertainment and self-reflection only, not medical, legal or financial advice.</Notice>
          </div>
        </section>
      </div>
    </div>
  );
}