"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { accentFor } from "@/lib/accent";
import { navGroups } from "@/lib/nav";
import { cn } from "@/lib/utils";

type Props = { onNavigate?: () => void };

export function Sidebar({ onNavigate }: Props) {
  const pathname = usePathname();
  const indicatorId = onNavigate ? "nav-indicator-mobile" : "nav-indicator-desktop";

  return (
    <aside className="flex h-full w-64 flex-col overflow-hidden border-r border-line bg-white" aria-label="Sidebar">
      <div className="flex h-16 shrink-0 items-center gap-2 border-b border-line px-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-white"><Sparkles size={18} /></span>
        <span className="font-display text-lg font-bold text-ink">MysticAI</span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {navGroups.map((group) => (
          <div key={group.label} className="mb-5">
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted/70">{group.label}</p>
            <ul className="space-y-1">
              {group.items.map(({ href, label, icon: Icon }) => {
                const active = href === "/dashboard" ? pathname === href : pathname.startsWith(href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      data-accent={accentFor(href)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "nav-item relative flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium",
                        active ? "nav-item-active" : "text-muted",
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId={indicatorId}
                          transition={{ type: "spring", stiffness: 380, damping: 30 }}
                          className="nav-indicator absolute left-0 top-2 h-6 w-1 rounded-r-full"
                        />
                      )}
                      <Icon size={19} className="shrink-0" />
                      <span className="truncate">{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}