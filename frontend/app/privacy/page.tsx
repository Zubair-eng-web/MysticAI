import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <PageShell title="Privacy Policy" intro="Draft policy for a student project. Review before any real public launch.">
      <h2 className="text-xl font-bold text-ink">What we store</h2>
      <p>Your account details, and the inputs and reports you choose to save (palm images, dream entries, numerology inputs, chat history).</p>
      <h2 className="text-xl font-bold text-ink">How we use it</h2>
      <p>To generate your analyses and reports. Text you submit may be sent to an AI provider such as Google Gemini to produce interpretations.</p>
      <h2 className="text-xl font-bold text-ink">Your control</h2>
      <p>You can export or delete your data, including uploaded images, from your account at any time.</p>
      <h2 className="text-xl font-bold text-ink">Security</h2>
      <p>Passwords are hashed, access to your data is checked on the server, and your reports are private to you.</p>
    </PageShell>
  );
}
