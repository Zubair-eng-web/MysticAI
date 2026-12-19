"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";

const stored = [
  "Account details (name, email, hashed password)",
  "Palm images you choose to save",
  "Dream entries and interpretations",
  "Numerology inputs and results",
  "Saved reports and notifications",
  "Assistant conversation history",
];

export function PrivacyView() {
  const [confirm, setConfirm] = useState(false);
  const [notice, setNotice] = useState("");
  const msg = "Backend is not connected yet. Export and deletion will work after Phase 11.";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink md:text-3xl">Privacy Center</h1>
        <p className="mt-1 text-muted">See what MysticAI stores about you and control it.</p>
      </div>

      <Card interactive={false}>
        <h2 className="font-bold text-ink">Data we store when you use MysticAI</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-muted">
          {stored.map((s) => <li key={s}>{s}</li>)}
        </ul>
      </Card>

      <Card interactive={false}>
        <h2 className="font-bold text-ink">Export your data</h2>
        <p className="mt-1 text-sm text-muted">Download a copy of everything stored for your account.</p>
        <Button type="button" variant="outline" className="mt-4" onClick={() => setNotice(msg)}><Download size={16} />Request export</Button>
      </Card>

      <Card interactive={false} className="border-red-200">
        <h2 className="font-bold text-danger">Delete your account</h2>
        <p className="mt-1 text-sm text-muted">Permanently removes your account, images, reports and history. This cannot be undone.</p>
        <Button type="button" variant="outline" className="mt-4 border-red-200 text-danger hover:border-danger hover:text-danger" onClick={() => setConfirm(true)}><Trash2 size={16} />Delete account</Button>
      </Card>

      {notice && <Notice>{notice}</Notice>}

      <AnimatePresence>
        {confirm && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setConfirm(false)}>
            <motion.div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="del-title"
              className="w-full max-w-md rounded-card bg-white p-6 shadow-card-hover"
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
            >
              <h2 id="del-title" className="text-lg font-bold text-ink">Delete your account?</h2>
              <p className="mt-2 text-sm text-muted">All your data will be permanently removed. This cannot be undone.</p>
              <div className="mt-5 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setConfirm(false)}>Cancel</Button>
                <Button type="button" className="bg-danger hover:bg-danger" onClick={() => { setConfirm(false); setNotice(msg); }}>Delete</Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
