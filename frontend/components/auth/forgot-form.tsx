"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AuthShell } from "@/components/auth/auth-shell";
import { Field } from "@/components/auth/field";
import { Button } from "@/components/ui/button";
import { forgotSchema, type ForgotValues } from "@/lib/schemas";

export function ForgotForm() {
  const [notice, setNotice] = useState("");
  const { register, handleSubmit, formState: { errors } } = useForm<ForgotValues>({ resolver: zodResolver(forgotSchema) });

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your email and we will send a reset link."
      footer={<Link href="/login" className="font-medium text-primary hover:underline">Back to log in</Link>}
    >
      <form
        noValidate
        onSubmit={handleSubmit(() => setNotice("Backend is not connected yet. Password reset will work after Phase 5."))}
        className="space-y-4"
      >
        <Field label="Email" type="email" autoComplete="email" placeholder="you@example.com" error={errors.email} {...register("email")} />
        {notice && <p role="status" className="rounded-lg bg-lavender px-3 py-2 text-sm text-primary">{notice}</p>}
        <Button type="submit" className="w-full">Send reset link</Button>
      </form>
    </AuthShell>
  );
}
