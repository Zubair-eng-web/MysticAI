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
import { loginSchema, type LoginValues } from "@/lib/schemas";

export function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const [error, setError] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values: LoginValues) {
    setError("");
    try {
      await login(values.email, values.password);
      router.push("/dashboard");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Login failed");
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to continue to MysticAI."
      footer={<>New here? <Link href="/register" className="font-medium text-primary hover:underline">Create an account</Link></>}
    >
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Field label="Email" type="email" autoComplete="email" placeholder="you@example.com" error={errors.email} {...register("email")} />
        <Field label="Password" type="password" autoComplete="current-password" error={errors.password} {...register("password")} />
        <div className="text-right text-sm">
          <Link href="/forgot-password" className="text-primary hover:underline">Forgot password?</Link>
        </div>
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">{error}</p>}
        <Button type="submit" className="w-full" disabled={isSubmitting}>{isSubmitting ? "Logging in..." : "Log in"}</Button>
      </form>
    </AuthShell>
  );
}
