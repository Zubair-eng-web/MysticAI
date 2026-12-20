import { VerifyBanner } from "@/components/auth/verify-banner";
import type { ReactNode } from "react";
import { RequireAuth } from "@/components/auth/require-auth";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <DashboardShell><VerifyBanner />
        {children}</DashboardShell>
    </RequireAuth>
  );
}
