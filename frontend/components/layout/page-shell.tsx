import type { ReactNode } from "react";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";

export function PageShell({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-4xl px-5 py-16">
        <h1 className="text-4xl font-extrabold tracking-tight text-ink">{title}</h1>
        {intro && <p className="mt-4 text-lg text-muted">{intro}</p>}
        <div className="mt-10 space-y-6 text-muted">{children}</div>
      </main>
      <Footer />
    </>
  );
}
