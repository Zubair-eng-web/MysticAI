import type { ReactNode } from "react";

export function AdminPage({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink md:text-3xl">{title}</h1>
        <p className="mt-1 text-muted">{description}</p>
      </div>
      {children}
    </div>
  );
}
