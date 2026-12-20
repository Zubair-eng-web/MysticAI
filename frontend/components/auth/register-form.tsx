"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/components/auth/auth-provider";
import { AuthShell } from "@/components/auth/auth-shell";
import { Field } from "@/components/auth/field";
import { Button } from "@/components/ui/button";
import { registerSchema, type RegisterValues } from "@/lib/schemas";

export function RegisterForm() {
  const { register: signUp } = useAuth();
  const router = useRouter();
  const [error, setError] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema) });

  async function onSubmit(values: RegisterValues) {
    setError("");
    try {
      await signUp(values.fullName, values.email, values.password);
      router.push("/dashboard");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Registration failed");
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start exploring with MysticAI."
      footer={<>Already have an account? <Link href="/login" className="font-medium text-primary hover:underline">Log in</Link></>}
    >
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">{error}</p>}
        <Button type="submit" className="w-full" disabled={isSubmitting}>{isSubmitting ? "Creating account..." : "Create account"}</Button>
      </form>
    </AuthShell>
  );
}
