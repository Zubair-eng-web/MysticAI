import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { UsersView } from "@/components/admin/admin-views";

export const metadata: Metadata = { title: "Admin - Users" };

export default function AdminUsersPage() {
  return (
    <AdminPage title="Users" description="Search users, change roles and disable accounts.">
      <UsersView />
    </AdminPage>
  );
}