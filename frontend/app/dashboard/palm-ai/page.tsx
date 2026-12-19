import type { Metadata } from "next";
import { PalmView } from "@/components/dashboard/palm-view";

export const metadata: Metadata = { title: "Palm AI" };

export default function PalmPage() {
  return <PalmView />;
}
