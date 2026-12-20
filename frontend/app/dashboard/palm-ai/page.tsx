import type { Metadata } from "next";
import { PalmTabs } from "@/components/palm/palm-tabs";

export const metadata: Metadata = { title: "Palm AI" };

export default function PalmPage() {
  return <PalmTabs />;
}