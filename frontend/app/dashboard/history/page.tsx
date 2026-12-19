import type { Metadata } from "next";
import { ListView } from "@/components/dashboard/list-view";

export const metadata: Metadata = { title: "History" };

export default function HistoryPage() {
  return <ListView title="History" description="Palm, dream, numerology and conversation history in one place." icon="history" emptyTitle="Nothing saved yet" emptyText="Your analyses and conversations will be listed here." filters={["All", "Palm", "Dream", "Numerology", "Chats"]} />;
}
