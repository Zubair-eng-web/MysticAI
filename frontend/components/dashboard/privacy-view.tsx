"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Eraser, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { PremiumModal } from "@/components/ui/premium-modal";
import { deleteMyAccount, deleteMyData, exportMyData } from "@/lib/api";
import { downloadBlob } from "@/lib/use-load";

const stored = [
  "Account details (name, email, hashed password)",
  "Palm reading results (the photo itself is never stored)",
  "Dream entries and interpretations",
  "Saved reports and notifications",
  "Assistant conversation history",
  "Feedback you send to us",
];

type Mode = "none" | "data" | "account";

export function PrivacyView() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("none");
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  function close() {
    setMode("none");
    setTyped("");
  }

  async function doExport() {
    setBusy(true);
    setNotice("");
    try {
      downloadBlob(await exportMyData(), "mysticai-export.json");
      setNotice("Your data export was downloaded.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Export failed.");
    } finally {
      setBusy(false);
    }
  }

  async function doDelete() {
    setBusy(true);
    try {
      if (mode === "account") {
        await deleteMyAccount();
        router.push("/");
        return;
      }
      await deleteMyData();
      setNotice("Your saved data was deleted. Your account is still active.");
      close();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Deletion failed.");
      close();
    } finally {
      setBusy(false);
    }
  }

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
        <p className="mt-1 text-sm text-muted">Download a JSON copy of everything stored for your account.</p>
        <Button type="button" variant="outline" className="mt-4" disabled={busy} onClick={doExport}><Download size={16} />Download export</Button>
      </Card>

      <Card interactive={false}>
        <h2 className="font-bold text-ink">Delete my saved data</h2>
        <p className="mt-1 text-sm text-muted">Removes dreams, palm readings, reports, chats and notifications. Your account stays.</p>
        <Button type="button" variant="outline" className="mt-4" onClick={() => setMode("data")}><Eraser size={16} />Delete saved data</Button>
      </Card>

      <Card interactive={false} className="border-red-200">
        <h2 className="font-bold text-danger">Delete your account</h2>
        <p className="mt-1 text-sm text-muted">Permanently removes your account and all your data. This cannot be undone.</p>
        <Button type="button" variant="outline" className="mt-4 border-red-200 text-danger hover:border-danger hover:text-danger" onClick={() => setMode("account")}><Trash2 size={16} />Delete account</Button>
      </Card>

      {notice && <Notice>{notice}</Notice>}

      <PremiumModal open={mode !== "none"} onClose={close} title={mode === "account" ? "Delete your account?" : "Delete your saved data?"}>
        <p className="text-sm text-muted">
          {mode === "account" ? "Your account and all data will be permanently removed." : "All your saved data will be permanently removed."} This cannot be undone.
        </p>
        <label className="mt-4 block text-sm text-ink">
          Type <strong>DELETE</strong> to confirm
          <input value={typed} onChange={(e) => setTyped(e.target.value)} className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-danger" />
        </label>
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={close}>Cancel</Button>
          <Button type="button" className="bg-danger hover:bg-danger" disabled={typed !== "DELETE" || busy} onClick={doDelete}>Delete</Button>
        </div>
      </PremiumModal>
    </div>
  );
}