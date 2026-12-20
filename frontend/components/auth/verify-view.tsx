"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { verifyEmail } from "@/lib/api";

export function VerifyView() {
  const token = useSearchParams().get("token") ?? "";
  const started = useRef(false);
  const [status, setStatus] = useState<"loading" | "ok" | "error">(token ? "loading" : "error");
  const [message, setMessage] = useState(token ? "" : "This link is invalid or has expired.");

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true; // the token works once, so never call twice
    verifyEmail(token)
      .then(() => setStatus("ok"))
      .catch((e: unknown) => {
        setMessage(e instanceof Error ? e.message : "Something went wrong.");
        setStatus("error");
      });
  }, [token]);

  return (
    <AuthShell
      title={status === "ok" ? "Email verified" : status === "loading" ? "Verifying your email" : "Could not verify"}
      subtitle={status === "ok" ? "Thank you. Your email address is confirmed." : status === "loading" ? "One moment..." : message}
      footer={<Link href="/login" className="font-medium text-primary hover:underline">Go to log in</Link>}
    >
      {status === "ok" && <Link href="/dashboard" className="text-sm font-medium text-primary hover:underline">Open dashboard</Link>}
      {status === "error" && <p className="text-sm text-muted">Log in and use the reminder at the top of the dashboard to get a new verification email.</p>}
    </AuthShell>
  );
}