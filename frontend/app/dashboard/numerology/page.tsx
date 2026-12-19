import type { Metadata } from "next";
import { NumerologyView } from "@/components/dashboard/numerology-view";

export const metadata: Metadata = { title: "Numerology" };

export default function NumerologyPage() {
  return <NumerologyView />;
}
