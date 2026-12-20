"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Calculator } from "lucide-react";
import { Field } from "@/components/auth/field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { calculateNumerology, type NumberInsight, type NumerologyResult } from "@/lib/api";
import { numerologySchema, type NumerologyValues } from "@/lib/schemas";

const LABELS: { key: keyof Omit<NumerologyResult, "target_year" | "disclaimer">; label: string }[] = [
  { key: "life_path", label: "Life Path" },
  { key: "destiny", label: "Expression (Destiny)" },
  { key: "soul_urge", label: "Soul Urge" },
  { key: "personality", label: "Personality" },
  { key: "birthday", label: "Birthday" },
  { key: "personal_year", label: "Personal Year" },
];

function ResultCard({ label, insight }: { label: string; insight: NumberInsight }) {
  return (
    <Card variant="aurora" className="num-card h-full">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
          <p className="mt-1 text-base font-bold text-ink">{insight.title}</p>
        </div>
        <span className="num-badge" aria-label={`${label} number ${insight.number}`}>{insight.number}</span>
      </div>
      {insight.is_master && (
        <span className="mt-2 inline-block rounded-full border border-[#E3CF9A] bg-[#FBF6E6] px-2.5 py-0.5 text-xs font-medium text-[#8A6A1F]">
          Master number
        </span>
      )}
      <ul className="mt-3 flex flex-wrap gap-2" aria-label="Keywords">
        {insight.keywords.map((k) => (
          <li key={k} className="kw-chip">{k}</li>
        ))}
      </ul>
      <p className="mt-3 text-sm leading-relaxed text-muted">{insight.summary}</p>
    </Card>
  );
}

export function NumerologyView() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<NumerologyResult | null>(null);
  const { register, handleSubmit, formState: { errors } } = useForm<NumerologyValues>({
    resolver: zodResolver(numerologySchema),
    defaultValues: { language: "en" },
  });

  async function onSubmit(values: NumerologyValues) {
    setLoading(true);
    setError("");
    try {
      setResult(await calculateNumerology({ fullName: values.fullName, birthDate: values.dateOfBirth }));
    } catch (e) {
      setResult(null);
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-bold text-ink md:text-3xl">Numerology</h1>
      <p className="mt-1 text-muted">Enter your details to calculate your core numbers.</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <Card interactive={false} className="lg:col-span-2 lg:self-start">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
            <Notice>Use English letters for the name. Results are shown in English for now.</Notice>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              <Calculator size={16} />{loading ? "Calculating..." : "Calculate"}
            </Button>
          </form>
        </Card>

        <Card variant="gold" interactive={false} className="lg:col-span-3">
          <h2 className="font-bold text-ink">Your Numerology Profile</h2>
          <div className="mt-4">
            {result ? (
              <div className="grid gap-5 sm:grid-cols-2">
                {LABELS.map(({ key, label }) => (
                  <ResultCard
                    key={key}
                    label={key === "personal_year" ? `Personal Year ${result.target_year}` : label}
                    insight={result[key]}
                  />
                ))}
              </div>
            ) : (
              <EmptyState icon={Calculator} title="No results yet" text="Life Path, Expression, Soul Urge, Personality, Birthday and Personal Year numbers will appear here." />
            )}
          </div>
          <p className="mt-4 text-xs text-muted">{result?.disclaimer ?? "Numerology is a traditional practice for entertainment and self-reflection. It is not scientifically validated."}</p>
        </Card>
      </div>
    </div>
  );
}