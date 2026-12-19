"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Calculator, Info } from "lucide-react";
import { Field } from "@/components/auth/field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { numerologySchema, type NumerologyValues } from "@/lib/schemas";

export function NumerologyView() {
  const [notice, setNotice] = useState("");
  const { register, handleSubmit, formState: { errors } } = useForm<NumerologyValues>({
    resolver: zodResolver(numerologySchema),
    defaultValues: { language: "en" },
  });

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-bold text-ink md:text-3xl">Numerology</h1>
      <p className="mt-1 text-muted">Enter your details to calculate your core numbers with visible steps.</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <Card interactive={false} className="lg:col-span-2">
          <form noValidate onSubmit={handleSubmit(() => setNotice("The calculation engine is not connected yet. It will be added in Phase 6."))} className="space-y-4">
            <Field label="Full name" autoComplete="name" error={errors.fullName} {...register("fullName")} />
            <Field label="Date of birth" type="date" error={errors.dateOfBirth} {...register("dateOfBirth")} />
            <div>
              <label htmlFor="language" className="mb-1.5 block text-sm font-medium text-ink">Preferred language</label>
              <select id="language" {...register("language")} className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none focus:border-primary">
                <option value="en">English</option>
                <option value="ur">Urdu</option>
                <option value="roman-ur">Roman Urdu</option>
                <option value="sd">Sindhi</option>
              </select>
            </div>
            {notice && (
              <p role="status" className="flex items-start gap-2 rounded-lg bg-lavender px-3 py-2 text-sm text-primary">
                <Info size={16} className="mt-0.5 shrink-0" />{notice}
              </p>
            )}
            <Button type="submit" className="w-full"><Calculator size={16} />Calculate</Button>
          </form>
        </Card>

        <Card interactive={false} className="lg:col-span-3">
          <h2 className="font-bold text-ink">Your results</h2>
          <div className="mt-4">
            <EmptyState icon={Calculator} title="No results yet" text="Life Path, Expression, Soul Urge, Personality, Birthday and Personal Year numbers will appear here with their calculation steps." />
          </div>
          <p className="mt-4 text-xs text-muted">Numerology is a traditional practice for entertainment and self-reflection. It is not scientifically validated.</p>
        </Card>
      </div>
    </div>
  );
}
