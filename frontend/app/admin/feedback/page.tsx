import type { Metadata } from "next";
import { MessageSquareWarning } from "lucide-react";
import { AdminPage } from "@/components/admin/admin-page";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Admin - Feedback" };

export default function AdminFeedback() {
  return (
    <AdminPage title="Feedback" description="User suggestions and reports about inaccurate AI responses.">
      <Card interactive={false}>
        <EmptyState icon={MessageSquareWarning} title="No feedback yet" text="Feedback submitted by users will be listed here." />
      </Card>
    </AdminPage>
  );
}
