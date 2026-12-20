import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { OverviewView } from "@/components/admin/admin-views";

export const metadata: Metadata = { title: "Admin - Overview" };

export default function AdminOverviewPage() {
  return (
    <AdminPage title="Overview" description="A quick look at users and usage.">
      <OverviewView />
    </AdminPage>
  );
}