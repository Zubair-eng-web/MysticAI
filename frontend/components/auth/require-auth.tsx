"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";

export function RequireAuth({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { user, status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "anonymous") router.replace("/login");
  }, [status, router]);

  if (status !== "authenticated" || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white" role="status" aria-live="polite">
        <p className="text-sm text-muted">Loading your session...</p>
      </div>
    );
  }

  if (admin && user.role !== "admin") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-white px-5 text-center">
        <ShieldAlert size={32} className="text-danger" />
        <h1 className="text-xl font-bold text-ink">Access denied</h1>
        <p className="max-w-sm text-sm text-muted">You need an administrator account to view this area.</p>
        <Button href="/dashboard">Back to dashboard</Button>
        <Link href="/" className="text-sm text-muted hover:text-primary">Home</Link>
      </div>
    );
  }

  return <>{children}</>;
}
