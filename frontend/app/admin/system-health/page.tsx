import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Admin - System health" };

const checks = ["API", "Database", "AI provider (Gemini)", "File storage"];

export default function AdminHealth() {
  return (
    <AdminPage title="System health" description="Status of the services MysticAI depends on.">
      <Card interactive={false} className="divide-y divide-line p-0">
        {checks.map((c) => (
          <div key={c} className="flex items-center justify-between p-5">
            <p className="font-medium text-ink">{c}</p>
            <span className="rounded-full bg-surface px-3 py-1 text-xs font-medium text-muted">Not checked yet</span>
          </div>
        ))}
      </Card>
    </AdminPage>
  );
}
