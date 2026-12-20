import type { Metadata } from "next";
import { Suspense } from "react";
import { VerifyView } from "@/components/auth/verify-view";

export const metadata: Metadata = { title: "Verify email" };

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyView />
    </Suspense>
  );
}