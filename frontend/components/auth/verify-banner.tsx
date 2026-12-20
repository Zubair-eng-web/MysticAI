"use client";

import { useEffect, useState } from "react";
import { getMe, resendVerification } from "@/lib/api";

export function VerifyBanner() {
  const [show, setShow] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    getMe()
      .then((u) => { if (alive && u.email_verified === false) setShow(true); })
      .catch(() => { /* not logged in or server down: show nothing */ });
    return () => { alive = false; };
  }, []);

  async function resend() {
    setBusy(true);
    setNote("");
    try {
      const status = await resendVerification();
      if (status === "already_verified") setShow(false);
      else setNote("Verification email sent. Check your inbox.");
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Could not send the email.");
    } finally {
      setBusy(false);
    }
  }

  if (!show) return null;
  return (
    <div role="status" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-lavender px-4 py-3 text-sm text-ink">
      <span>{note || "Please verify your email address. We sent you a link when you signed up."}</span>
      <button type="button" disabled={busy} onClick={resend} className="font-medium text-primary hover:underline disabled:opacity-50">
        Resend email
      </button>
    </div>
  );
}