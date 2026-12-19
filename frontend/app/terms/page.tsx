import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";

export const metadata: Metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <PageShell title="Terms of Service" intro="Draft terms for a student project. Review before any real public launch.">
      <h2 className="text-xl font-bold text-ink">Entertainment only</h2>
      <p>MysticAI is for entertainment and self-reflection. Results are not scientific predictions and must not be used for medical, legal, financial or life decisions.</p>
      <h2 className="text-xl font-bold text-ink">Your account</h2>
      <p>You are responsible for keeping your login details safe and for the content you upload.</p>
      <h2 className="text-xl font-bold text-ink">Availability</h2>
      <p>The service depends on third-party providers and may be unavailable at times. We show an honest error instead of fake results.</p>
    </PageShell>
  );
}
