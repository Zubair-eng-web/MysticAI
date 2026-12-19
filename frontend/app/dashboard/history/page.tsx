import type { Metadata } from "next";
import { ComingSoon } from "@/components/dashboard/coming-soon";

export const metadata: Metadata = { title: "History" };

export default function HistoryPage() {
  return <ComingSoon title="History" description="Everything you saved." phase="Phase 10" />;
}
