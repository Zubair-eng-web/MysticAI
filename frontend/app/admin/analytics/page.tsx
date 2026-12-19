import type { Metadata } from "next";
import { BarChart3 } from "lucide-react";
import { AdminPage } from "@/components/admin/admin-page";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Admin - Analytics" };

export default function AdminAnalytics() {
  return (
    <AdminPage title="Analytics" description="Usage of Palm AI, Dream AI, Numerology and the assistant.">
      <div className="grid gap-5 lg:grid-cols-2">
        {["Analyses over time", "Usage by module"].map((t) => (
          <Card key={t} interactive={false}>
            <h2 className="font-bold text-ink">{t}</h2>
            <div className="mt-4"><EmptyState icon={BarChart3} title="No data yet" text="Charts will be drawn from real usage once the backend is connected." /></div>
          </Card>
        ))}
      </div>
    </AdminPage>
  );
}
