import Link from "next/link";
import { Activity, ArrowRight, BarChart3, FileText, Hand, Hash, MessageCircle, Moon, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

const quick = [
  { href: "/dashboard/palm-ai", title: "Palm AI", text: "Upload a palm image", icon: Hand },
  { href: "/dashboard/dream-ai", title: "Dream AI", text: "Explore a dream", icon: Moon },
  { href: "/dashboard/numerology", title: "Numerology", text: "Calculate your numbers", icon: Hash },
  { href: "/dashboard/assistant", title: "Assistant", text: "Ask MysticAI", icon: MessageCircle },
];

export function DashboardHome() {
  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-ink md:text-3xl">Welcome to MysticAI</h1>
        <p className="mt-1 text-muted">Choose a tool to begin. Everything here is for entertainment and self-reflection.</p>
      </div>

      <section aria-label="Quick access" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {quick.map(({ href, title, text, icon: Icon }) => (
          <Link key={href} href={href} className="block">
            <Card className="h-full p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-primary"><Icon size={20} /></span>
              <h2 className="mt-3 font-bold text-ink">{title}</h2>
              <p className="mt-1 flex items-center gap-1 text-sm text-muted">{text}<ArrowRight size={14} /></p>
            </Card>
          </Link>
        ))}
      </section>

      <section aria-label="Usage" className="grid gap-4 sm:grid-cols-3">
        {["Completed analyses", "Saved reports", "AI requests"].map((label) => (
          <Card key={label} interactive={false} className="p-5">
            <p className="flex items-center gap-2 text-sm text-muted"><BarChart3 size={16} />{label}</p>
            <p className="mt-2 text-2xl font-bold text-ink">-</p>
            <p className="text-xs text-muted">Available after backend is connected</p>
          </Card>
        ))}
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <Card interactive={false}>
          <h2 className="flex items-center gap-2 font-bold text-ink"><FileText size={18} className="text-primary" />Recent reports</h2>
          <div className="mt-4"><EmptyState icon={FileText} title="No reports yet" text="Your saved reports will appear here after your first analysis." /></div>
        </Card>
        <Card interactive={false}>
          <h2 className="flex items-center gap-2 font-bold text-ink"><Activity size={18} className="text-primary" />Recent activity</h2>
          <div className="mt-4"><EmptyState icon={Activity} title="No activity yet" text="Your latest actions will be listed here." /></div>
        </Card>
      </section>

      <Card interactive={false} className="bg-lavender/50">
        <h2 className="flex items-center gap-2 font-bold text-ink"><Sparkles size={18} className="text-primary" />Daily reflection</h2>
        <p className="mt-2 text-sm text-muted">Personalised reflections will be based on your own saved results. Complete an analysis to unlock them.</p>
      </Card>
    </div>
  );
}
