import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <PageShell title="About MysticAI" intro="An AI-powered self-discovery platform built as a Final Year Project.">
      <p>MysticAI combines computer vision, deterministic calculations and large language models to offer palm image reflection, dream interpretation and numerology in one place.</p>
      <p>We believe in being honest about limits. These tools are for entertainment and self-reflection. They are not scientific, they cannot predict the future, and they never replace medical or psychological advice.</p>
    </PageShell>
  );
}
