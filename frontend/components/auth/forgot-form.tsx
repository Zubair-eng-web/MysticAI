"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { forgotPassword } from "@/lib/api";

const inputClass = "mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-primary";

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const value = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(value)) {
      setError("Enter a valid email address.");
      return;
    }
    setBusy(true);
    try {
      await forgotPassword(value);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter your email and we will send you a reset link."
      footer={<>Remembered it? <Link href="/login" className="font-medium text-primary hover:underline">Back to log in</Link></>}
    >
      {sent ? (
        <p role="status" className="rounded-lg bg-lavender px-3 py-3 text-sm text-ink">
          If an account with that email exists, a reset link has been sent. The link works for 1 hour. Check your spam folder too.
        </p>
      ) : (
        <form noValidate onSubmit={onSubmit} className="space-y-4">
          <label className="block text-sm font-medium text-ink">
            Email
            <input type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
          </label>
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">{error}</p>}
          <Button type="submit" className="w-full" disabled={busy}>{busy ? "Sending..." : "Send reset link"}</Button>
        </form>
      )}
    </AuthShell>
  );
}

export const ForgotPasswordForm = ForgotForm;
export default ForgotForm;