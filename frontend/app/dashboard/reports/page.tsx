import type { Metadata } from "next";
import { ComingSoon } from "@/components/dashboard/coming-soon";

export const metadata: Metadata = { title: "Reports" };

export default function ReportsPage() {
  return <ComingSoon title="Reports" description="Your saved reports." phase="Phase 10" />;
}
