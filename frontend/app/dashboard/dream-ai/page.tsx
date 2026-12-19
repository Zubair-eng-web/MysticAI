import type { Metadata } from "next";
import { ComingSoon } from "@/components/dashboard/coming-soon";

export const metadata: Metadata = { title: "Dream AI" };

export default function DreamPage() {
  return <ComingSoon title="Dream AI" description="Explore your dreams." phase="Phase 7" />;
}
