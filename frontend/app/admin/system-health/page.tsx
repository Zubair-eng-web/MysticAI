import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { HealthView } from "@/components/admin/admin-views";

export const metadata: Metadata = { title: "Admin - System health" };

export default function AdminSystemHealthPage() {
  return (
    <AdminPage title="System health" description="Database, migrations, AI key and model file checks.">
      <HealthView />
    </AdminPage>
  );
}