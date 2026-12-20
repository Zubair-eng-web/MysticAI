import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { AnalyticsView } from "@/components/admin/admin-views";

export const metadata: Metadata = { title: "Admin - Analytics" };

export default function AdminAnalytics() {
  return (
    <AdminPage title="Analytics" description="Usage of Palm AI, Dream AI, reports, chats and sign-ups.">
      <AnalyticsView />
    </AdminPage>
  );
}