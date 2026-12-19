import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";
import { Card } from "@/components/ui/card";
import { modules, platformFeatures } from "@/lib/content";

export const metadata: Metadata = { title: "Features" };

export default function FeaturesPage() {
  const all = [...modules, ...platformFeatures];
  return (
    <PageShell title="Features" intro="Everything MysticAI offers, for entertainment and self-reflection.">
      <div className="grid gap-5 sm:grid-cols-2">
        {all.map(({ icon: Icon, title, text }) => (
          <Card key={title}>
            <Icon size={22} className="text-primary" />
            <h2 className="mt-3 text-lg font-bold text-ink">{title}</h2>
            <p className="mt-1 text-sm">{text}</p>
          </Card>
        ))}
      </div>
    </PageShell>
  );
}
