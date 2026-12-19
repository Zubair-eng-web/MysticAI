import type { Metadata } from "next";
import { PrivacyView } from "@/components/dashboard/privacy-view";

export const metadata: Metadata = { title: "Privacy Center" };

export default function PrivacyCenterPage() {
  return <PrivacyView />;
}
