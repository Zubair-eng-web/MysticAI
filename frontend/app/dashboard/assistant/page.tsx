import type { Metadata } from "next";
import { ComingSoon } from "@/components/dashboard/coming-soon";

export const metadata: Metadata = { title: "Assistant" };

export default function AssistantPage() {
  return <ComingSoon title="Assistant" description="Chat with the MysticAI Assistant." phase="Phase 9" />;
}
