import type { Metadata } from "next";
import { Users } from "lucide-react";
import { AdminPage } from "@/components/admin/admin-page";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Admin - Users" };

export default function AdminUsers() {
  return (
    <AdminPage title="Users" description="Search users, change roles and suspend accounts.">
      <Card interactive={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-line text-muted"><th className="py-2 pr-4 font-medium">Name</th><th className="py-2 pr-4 font-medium">Email</th><th className="py-2 pr-4 font-medium">Role</th><th className="py-2 pr-4 font-medium">Status</th><th className="py-2 font-medium">Joined</th></tr></thead>
          </table>
        </div>
        <div className="mt-4"><EmptyState icon={Users} title="No users to show" text="User management will work after the database and authentication are connected." /></div>
      </Card>
    </AdminPage>
  );
}
