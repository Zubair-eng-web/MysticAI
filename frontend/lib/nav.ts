import {
  Bell, FileText, Hand, Hash, History, LayoutDashboard, MessageCircle,
  Moon, Settings, ShieldCheck, User,
} from "lucide-react";

export const navGroups = [
  { label: "Main", items: [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/dashboard/assistant", label: "Assistant", icon: MessageCircle },
  ] },
  { label: "AI Tools", items: [
    { href: "/dashboard/palm-ai", label: "Palm AI", icon: Hand },
    { href: "/dashboard/dream-ai", label: "Dream AI", icon: Moon },
    { href: "/dashboard/numerology", label: "Numerology", icon: Hash },
  ] },
  { label: "Library", items: [
    { href: "/dashboard/reports", label: "Reports", icon: FileText },
    { href: "/dashboard/history", label: "History", icon: History },
    { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
  ] },
  { label: "Account", items: [
    { href: "/dashboard/profile", label: "Profile", icon: User },
    { href: "/dashboard/privacy", label: "Privacy", icon: ShieldCheck },
    { href: "/dashboard/settings", label: "Settings", icon: Settings },
  ] },
];

export const pageTitles: Record<string, string> = Object.fromEntries(
  navGroups.flatMap((g) => g.items.map((i) => [i.href, i.label])),
);
