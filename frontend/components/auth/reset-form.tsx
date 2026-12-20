"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { resetPassword } from "@/lib/api";

const inputClass = "mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-primary";

export function ResetForm() {
  const token = useSearchParams().get("token") ?? "";
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 8 || password.length > 128) return setError("Password must be 8 to 128 characters.");
    if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return setError("Password must include a letter and a number.");
    if (password !== confirm) return setError("Passwords do not match.");
    setBusy(true);
    try {
      await resetPassword(token, password);
      setDone(true);
      setTimeout(() => router.push("/login"), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const footer = <Link href="/login" className="font-medium text-primary hover:underline">Back to log in</Link>;

  if (!token) {
    return (
      <AuthShell title="Reset link missing" subtitle="Open the link from your email, or ask for a new one." footer={footer}>
        <Link href="/forgot-password" className="text-sm font-medium text-primary hover:underline">Request a new reset link</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Choose a new password" subtitle="Use at least 8 characters with a letter and a number." footer={footer}>
      {done ? (
        <p role="status" className="rounded-lg bg-lavender px-3 py-3 text-sm text-ink">Your password was updated. Redirecting to log in...</p>
      ) : (
        <form noValidate onSubmit={onSubmit} className="space-y-4">
          <label className="block text-sm font-medium text-ink">
            New password
            <input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
          </label>
          <label className="block text-sm font-medium text-ink">
            Confirm new password
            <input type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputClass} />
          </label>
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">
              {error} {error.includes("invalid or has expired") && <Link href="/forgot-password" className="font-medium underline">Get a new link</Link>}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={busy}>{busy ? "Saving..." : "Update password"}</Button>
        </form>
      )}
    </AuthShell>
  );
}