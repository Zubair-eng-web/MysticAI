import type { Metadata } from "next";
import { ComingSoon } from "@/components/dashboard/coming-soon";

export const metadata: Metadata = { title: "Numerology" };

export default function NumerologyPage() {
  return <ComingSoon title="Numerology" description="Calculate your core numbers." phase="Phase 6" />;
}
