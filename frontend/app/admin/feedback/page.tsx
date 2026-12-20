import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { FeedbackView } from "@/components/admin/admin-views";

export const metadata: Metadata = { title: "Admin - Feedback" };

export default function AdminFeedbackPage() {
  return (
    <AdminPage title="Feedback" description="Bug reports and ideas sent by users.">
      <FeedbackView />
    </AdminPage>
  );
}