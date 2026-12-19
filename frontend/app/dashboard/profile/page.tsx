import type { Metadata } from "next";
import { ComingSoon } from "@/components/dashboard/coming-soon";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return <ComingSoon title="Profile" description="Manage your profile." phase="Phase 5" />;
}
