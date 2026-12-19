"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AuthShell } from "@/components/auth/auth-shell";
import { Field } from "@/components/auth/field";
import { Button } from "@/components/ui/button";
import { registerSchema, type RegisterValues } from "@/lib/schemas";

export function RegisterForm() {
  const [notice, setNotice] = useState("");
  const { register, handleSubmit, formState: { errors } } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema) });

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start exploring with MysticAI."
      footer={<>Already have an account? <Link href="/login" className="font-medium text-primary hover:underline">Log in</Link></>}
    >
      <form
        noValidate
        onSubmit={handleSubmit(() => setNotice("Backend is not connected yet. Registration will work after Phase 5."))}
        className="space-y-4"
      >
        <Field label="Full name" autoComplete="name" error={errors.fullName} {...register("fullName")} />
        <Field label="Email" type="email" autoComplete="email" placeholder="you@example.com" error={errors.email} {...register("email")} />
        <Field label="Password" type="password" autoComplete="new-password" error={errors.password} {...register("password")} />
        <Field label="Confirm password" type="password" autoComplete="new-password" error={errors.confirmPassword} {...register("confirmPassword")} />
        <div>
          <label className="flex items-start gap-2 text-sm text-muted">
            <input type="checkbox" className="mt-1 accent-primary" {...register("acceptTerms")} />
            <span>I accept the <Link href="/terms" className="text-primary hover:underline">Terms</Link> and <Link href="/privacy" className="text-primary hover:underline">Privacy Policy</Link>, and understand MysticAI is for entertainment and self-reflection.</span>
          </label>
          {errors.acceptTerms && <p role="alert" className="mt-1 text-xs text-danger">{errors.acceptTerms.message}</p>}
        </div>
        {notice && <p role="status" className="rounded-lg bg-lavender px-3 py-2 text-sm text-primary">{notice}</p>}
        <Button type="submit" className="w-full">Create account</Button>
      </form>
    </AuthShell>
  );
}
