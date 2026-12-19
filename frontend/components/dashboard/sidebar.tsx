"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronsLeft, ChevronsRight, Sparkles } from "lucide-react";
import { navGroups } from "@/lib/nav";
import { cn } from "@/lib/utils";

type Props = { collapsed: boolean; onToggle: () => void; onNavigate?: () => void; mobile?: boolean };

export function Sidebar({ collapsed, onToggle, onNavigate, mobile = false }: Props) {
  const pathname = usePathname();
  const isCollapsed = collapsed && !mobile;

  return (
    <motion.aside
      initial={false}
      animate={{ width: isCollapsed ? 76 : 256 }}
      transition={{ type: "spring", stiffness: 320, damping: 34 }}
      className="flex h-full flex-col overflow-hidden border-r border-line bg-white"
      aria-label="Sidebar"
    >
      <div className="flex h-16 shrink-0 items-center gap-2 border-b border-line px-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-white"><Sparkles size={18} /></span>
        {!isCollapsed && <span className="font-display text-lg font-bold text-ink">MysticAI</span>}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {navGroups.map((group) => (
          <div key={group.label} className="mb-5">
            {!isCollapsed ? (
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted/70">{group.label}</p>
            ) : (
              <div className="mx-3 mb-2 border-t border-line" />
            )}
            <ul className="space-y-1">
              {group.items.map(({ href, label, icon: Icon }) => {
                const active = href === "/dashboard" ? pathname === href : pathname.startsWith(href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      title={isCollapsed ? label : undefined}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                        active ? "bg-lavender text-primary" : "text-muted hover:bg-surface hover:text-ink",
                        isCollapsed && "justify-center px-0",
                      )}
                    >
                      {active && <span className="absolute left-0 top-2 h-6 w-1 rounded-r-full bg-primary" />}
                      <Icon size={19} className="shrink-0" />
                      {!isCollapsed && <span className="truncate">{label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {!mobile && (
        <div className="border-t border-line p-3">
          <button
            type="button"
            onClick={onToggle}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn("flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm text-muted transition-colors hover:bg-surface hover:text-ink", isCollapsed && "justify-center px-0")}
          >
            {isCollapsed ? <ChevronsRight size={19} /> : <><ChevronsLeft size={19} /><span>Collapse</span></>}
          </button>
        </div>
      )}
    </motion.aside>
  );
}
