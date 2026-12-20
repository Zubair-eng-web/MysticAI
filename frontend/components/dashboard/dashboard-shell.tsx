"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { X } from "lucide-react";
import { Sidebar } from "@/components/dashboard/sidebar";
import { Topbar } from "@/components/dashboard/topbar";
import { accentFor } from "@/lib/accent";

export function DashboardShell({ children }: { children: ReactNode }) {
  const [drawer, setDrawer] = useState(false);
  const pathname = usePathname();

  // Low-memory or low-core PCs get static borders (hover and focus effects stay). See globals.css [data-fx="lite"].
  useEffect(() => {
    const nav = navigator as Navigator & { deviceMemory?: number };
    const lowMemory = nav.deviceMemory !== undefined && nav.deviceMemory <= 4;
    const fewCores = typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 2;
    if (lowMemory || fewCores) document.documentElement.dataset.fx = "lite";
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex h-screen bg-white" data-accent={accentFor(pathname)}>
        <div className="hidden md:block">
          <Sidebar />
        </div>

        <AnimatePresence>
          {drawer && (
            <>
              <motion.div
                className="fixed inset-0 z-40 bg-ink/30 md:hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setDrawer(false)}
              />
              <motion.div
                className="fixed inset-y-0 left-0 z-50 md:hidden"
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                transition={{ type: "tween", duration: 0.22 }}
              >
                <button type="button" aria-label="Close menu" onClick={() => setDrawer(false)} className="absolute right-3 top-4 z-10 rounded-lg p-1.5 text-muted hover:bg-lavender">
                  <X size={20} />
                </button>
                <Sidebar onNavigate={() => setDrawer(false)} />
              </motion.div>
            </>
          )}
        </AnimatePresence>

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onMenu={() => setDrawer(true)} />
          <main className="flex-1 overflow-y-auto bg-white p-4 md:p-8">{children}</main>
        </div>
      </div>
    </MotionConfig>
  );
}