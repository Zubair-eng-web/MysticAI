import type { Metadata } from "next";
import { ComingSoon } from "@/components/dashboard/coming-soon";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyCenterPage() {
  return <ComingSoon title="Privacy" description="Export or delete your data." phase="Phase 11" />;
}
