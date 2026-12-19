import type { Metadata } from "next";
import { ComingSoon } from "@/components/dashboard/coming-soon";

export const metadata: Metadata = { title: "Palm AI" };

export default function PalmPage() {
  return <ComingSoon title="Palm AI" description="Upload a palm image for a reflection." phase="Phase 8" />;
}
