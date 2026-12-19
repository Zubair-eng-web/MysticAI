import type { Metadata } from "next";
import { DreamView } from "@/components/dashboard/dream-view";

export const metadata: Metadata = { title: "Dream AI" };

export default function DreamPage() {
  return <DreamView />;
}
