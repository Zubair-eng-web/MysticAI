import type { Metadata } from "next";
import { Activity, BarChart3, Users } from "lucide-react";
import { AdminPage } from "@/components/admin/admin-page";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";

export const metadata: Metadata = { title: "Admin" };

const stats = ["Total users", "Active users", "New registrations", "Analyses run", "AI requests", "Errors"];

export default function AdminHome() {
  return (
    <AdminPage title="Admin overview" description="Platform statistics at a glance.">
      <Notice>Admin access is not enforced yet. Server-side role checks will be added in Phase 5. No real data is shown until the backend is connected.</Notice>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((s) => (
          <Card key={s} interactive={false} className="p-5">
            <p className="flex items-center gap-2 text-sm text-muted"><BarChart3 size={16} />{s}</p>
            <p className="mt-2 text-2xl font-bold text-ink">-</p>
          </Card>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card interactive={false}><h2 className="font-bold text-ink">Recent activity</h2><div className="mt-4"><EmptyState icon={Activity} title="No activity yet" text="Platform events will be listed here." /></div></Card>
        <Card interactive={false}><h2 className="font-bold text-ink">Newest users</h2><div className="mt-4"><EmptyState icon={Users} title="No users yet" text="New registrations will appear here." /></div></Card>
      </div>
    </AdminPage>
  );
}
