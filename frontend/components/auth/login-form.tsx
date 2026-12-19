"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AuthShell } from "@/components/auth/auth-shell";
import { Field } from "@/components/auth/field";
import { Button } from "@/components/ui/button";
import { loginSchema, type LoginValues } from "@/lib/schemas";

export function LoginForm() {
  const [notice, setNotice] = useState("");
  const { register, handleSubmit, formState: { errors } } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to continue to MysticAI."
      footer={<>New here? <Link href="/register" className="font-medium text-primary hover:underline">Create an account</Link></>}
    >
      <form
        noValidate
        onSubmit={handleSubmit(() => setNotice("Backend is not connected yet. Login will work after Phase 5."))}
        className="space-y-4"
      >
        <Field label="Email" type="email" autoComplete="email" placeholder="you@example.com" error={errors.email} {...register("email")} />
        <Field label="Password" type="password" autoComplete="current-password" error={errors.password} {...register("password")} />
        <div className="text-right text-sm">
          <Link href="/forgot-password" className="text-primary hover:underline">Forgot password?</Link>
        </div>
        {notice && <p role="status" className="rounded-lg bg-lavender px-3 py-2 text-sm text-primary">{notice}</p>}
        <Button type="submit" className="w-full">Log in</Button>
      </form>
    </AuthShell>
  );
}
