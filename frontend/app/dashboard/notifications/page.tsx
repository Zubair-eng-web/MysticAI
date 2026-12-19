import type { Metadata } from "next";
import { ListView } from "@/components/dashboard/list-view";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsPage() {
  return <ListView title="Notifications" description="Updates about your analyses and account." icon="notifications" emptyTitle="No notifications" emptyText="You are all caught up." filters={["All", "Unread"]} />;
}
