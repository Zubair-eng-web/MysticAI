import type { Metadata } from "next";
import { ListView } from "@/components/dashboard/list-view";

export const metadata: Metadata = { title: "Reports" };

export default function ReportsPage() {
  return <ListView title="Reports" description="Your saved Palm, Dream, Numerology and combined reports." icon="reports" emptyTitle="No reports yet" emptyText="Generate an analysis and save it as a report to see it here." filters={["All", "Palm", "Dream", "Numerology", "Combined"]} />;
}
