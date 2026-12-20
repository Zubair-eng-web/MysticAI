"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, ChevronRight, LogOut, Menu, Settings, ShieldCheck, User as UserIcon } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { getUnreadCount } from "@/lib/api";
import { pageTitles } from "@/lib/nav";

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const title = pageTitles[pathname] ?? "Dashboard";
  const initial = (user?.full_name?.trim()[0] ?? "U").toUpperCase();

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    function load() {
      getUnreadCount().then(setUnread).catch(() => undefined);
    }
    load();
    window.addEventListener("mysticai:notifications", load);
    return () => window.removeEventListener("mysticai:notifications", load);
  }, [pathname]);

  async function handleLogout() {
    setOpen(false);
    await logout();
    router.replace("/login");
  }

  const itemClass = "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink hover:bg-lavender";

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-line bg-white px-4 md:px-6">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onMenu} aria-label="Open menu" className="rounded-lg p-2 text-ink hover:bg-lavender md:hidden">
          <Menu size={22} />
        </button>
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
          <Link href="/dashboard" className="text-muted hover:text-primary">Dashboard</Link>
          {pathname !== "/dashboard" && (
            <>
              <ChevronRight size={14} className="text-muted" />
              <span className="font-medium text-ink">{title}</span>
            </>
          )}
        </nav>
      </div>

      <div className="flex items-center gap-2">
        <Link href="/dashboard/notifications" aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"} className="relative rounded-lg p-2 text-muted transition-colors hover:bg-lavender hover:text-primary">
          <Bell size={20} />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-white">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Link>
        <div className="relative" ref={ref}>
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white"
          >
            {initial}
            <span className="sr-only">Account menu</span>
          </button>
          <AnimatePresence>
            {open && (
              <motion.div
                role="menu"
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.15 }}
                className="ab ab-aurora absolute right-0 mt-2 w-56 rounded-xl border border-line bg-white p-1.5 shadow-card-hover"
              >
                <div className="border-b border-line px-3 py-2">
                  <p className="truncate text-sm font-semibold text-ink">{user?.full_name}</p>
                  <p className="truncate text-xs text-muted">{user?.email}</p>
                </div>
                <Link role="menuitem" href="/dashboard/profile" onClick={() => setOpen(false)} className={itemClass}><UserIcon size={16} />Profile</Link>
                <Link role="menuitem" href="/dashboard/settings" onClick={() => setOpen(false)} className={itemClass}><Settings size={16} />Settings</Link>
                {user?.role === "admin" && (
                  <Link role="menuitem" href="/admin" onClick={() => setOpen(false)} className={itemClass}><ShieldCheck size={16} />Admin</Link>
                )}
                <button type="button" role="menuitem" onClick={handleLogout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-danger hover:bg-red-50"><LogOut size={16} />Log out</button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}