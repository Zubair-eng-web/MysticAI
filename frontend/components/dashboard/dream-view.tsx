"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Moon } from "lucide-react";
import { Field } from "@/components/auth/field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { interpretDream, type DreamResult } from "@/lib/api";
import { dreamSchema, type DreamValues } from "@/lib/schemas";

const selectClass = "h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none focus:border-primary";

type Extra = {
  detailed_interpretation?: string;
  dream_flow?: { beginning?: string; middle?: string; ending?: string };
  significant_moments?: string[];
  theme_details?: { theme: string; why: string }[];
  symbol_relationships?: string;
  emotion_links?: { emotion: string; event: string }[];
  ending_analysis?: string;
  contrasts?: string[];
  unresolved_details?: string[];
  interpretation_note?: string;
};
type FullInterpretation = DreamResult["interpretation"] & Extra;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <div className="mt-1.5 text-sm text-muted">{children}</div>
    </div>
  );
}

export function DreamView() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<DreamResult | null>(null);
  const { register, handleSubmit, formState: { errors } } = useForm<DreamValues>({
    resolver: zodResolver(dreamSchema),
    defaultValues: { language: "en", category: "" },
  });

  async function onSubmit(v: DreamValues) {
    setLoading(true);
    setError("");
    try {
      setResult(await interpretDream({
        title: v.title,
        description: v.description,
        dreamDate: v.dreamDate,
        emotions: v.emotions,
        category: v.category,
        language: v.language,
      }));
    } catch (e) {
      setResult(null);
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const it = result?.interpretation as FullInterpretation | undefined;
  const flow = it?.dream_flow;
  const flowItems = flow
    ? ([["Beginning", flow.beginning], ["Middle", flow.middle], ["Ending", flow.ending]] as const).filter(([, text]) => Boolean(text))
    : [];
  const moments = it?.significant_moments ?? [];
  const themeDetails = it?.theme_details ?? [];
  const emotionLinks = it?.emotion_links ?? [];
  const contrasts = it?.contrasts ?? [];
  const unresolved = it?.unresolved_details ?? [];

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-bold text-ink md:text-3xl">Dream AI</h1>
      <p className="mt-1 text-muted">Describe your dream and get a gentle, symbolic reflection.</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <Card interactive={false} className="lg:col-span-2 lg:self-start">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Field label="Dream title" error={errors.title} {...register("title")} />
            <Field label="Dream date" type="date" error={errors.dreamDate} {...register("dreamDate")} />
            <div>
              <label htmlFor="description" className="mb-1.5 block text-sm font-medium text-ink">Describe your dream</label>
              <textarea
                id="description"
                rows={7}
                {...register("description")}
                className="w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-primary"
              />
              {errors.description && <p role="alert" className="mt-1 text-xs text-danger">{errors.description.message}</p>}
            </div>
            <Field label="Emotions felt (optional)" error={errors.emotions} {...register("emotions")} />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="category" className="mb-1.5 block text-sm font-medium text-ink">Type</label>
                <select id="category" {...register("category")} className={selectClass}>
                  <option value="">Not sure</option>
                  <option value="recurring">Recurring</option>
                  <option value="lucid">Lucid</option>
                  <option value="nightmare">Nightmare</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label htmlFor="language" className="mb-1.5 block text-sm font-medium text-ink">Answer language</label>
                <select id="language" {...register("language")} className={selectClass}>
                  <option value="en">English</option>
                  <option value="ur">Urdu</option>
                  <option value="roman-ur">Roman Urdu</option>
                  <option value="sd">Sindhi</option>
                </select>
              </div>
            </div>
            <Notice>Your dream text is sent to Google Gemini to create the reflection. Do not include passwords or private ID numbers.</Notice>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              <Moon size={16} />{loading ? "Reflecting on your dream..." : "Interpret dream"}
            </Button>
          </form>
        </Card>

        <Card variant="aurora" interactive={false} className="lg:col-span-3">
          <h2 className="font-bold text-ink">Your reflection</h2>
          <div className="mt-4">
            {it ? (
              <div className="space-y-5">
                <Section title="Summary">{it.summary}</Section>
                {it.detailed_interpretation && <Section title="Overall interpretation"><p className="whitespace-pre-line">{it.detailed_interpretation}</p></Section>}
                {flowItems.length > 0 && (
                  <Section title="How the dream unfolds">
                    <ul className="space-y-1.5">
                      {flowItems.map(([label, text]) => (
                        <li key={label}><span className="font-medium text-ink">{label}:</span> {text}</li>
                      ))}
                    </ul>
                  </Section>
                )}
                {moments.length > 0 && (
                  <Section title="Most significant moments">
                    <ul className="list-disc space-y-1 pl-5">
                      {moments.map((m, i) => <li key={`${m}-${i}`}>{m}</li>)}
                    </ul>
                  </Section>
                )}
                {it.themes.length > 0 && (
                  <Section title="Themes">
                    <div className="flex flex-wrap gap-1.5">
                      {it.themes.map((t) => (
                        <span key={t} className="rounded-full bg-lavender px-2 py-0.5 text-xs text-primary">{t}</span>
                      ))}
                    </div>
                    {themeDetails.length > 0 && (
                      <ul className="mt-2 space-y-1.5">
                        {themeDetails.map((d, i) => (
                          <li key={`${d.theme}-${i}`}><span className="font-medium text-ink">{d.theme}:</span> {d.why}</li>
                        ))}
                      </ul>
                    )}
                  </Section>
                )}
                {it.symbols.length > 0 && (
                  <Section title="Symbols">
                    <ul className="space-y-1.5">
                      {it.symbols.map((s, i) => (
                        <li key={`${s.symbol}-${i}`}><span className="font-medium text-ink">{s.symbol}:</span> {s.meaning}</li>
                      ))}
                    </ul>
                    {it.symbol_relationships && <p className="mt-2">{it.symbol_relationships}</p>}
                  </Section>
                )}
                {(it.emotions_reflection || emotionLinks.length > 0) && (
                  <Section title="Emotions">
                    {it.emotions_reflection && <p>{it.emotions_reflection}</p>}
                    {emotionLinks.length > 0 && (
                      <ul className="mt-2 space-y-1.5">
                        {emotionLinks.map((e, i) => (
                          <li key={`${e.emotion}-${i}`}><span className="font-medium text-ink">{e.emotion}:</span> {e.event}</li>
                        ))}
                      </ul>
                    )}
                  </Section>
                )}
                {contrasts.length > 0 && (
                  <Section title="Contrasts worth noticing">
                    <ul className="list-disc space-y-1 pl-5">
                      {contrasts.map((c, i) => <li key={`${c}-${i}`}>{c}</li>)}
                    </ul>
                  </Section>
                )}
                {(it.ending_analysis || unresolved.length > 0) && (
                  <Section title="The ending">
                    {it.ending_analysis && <p>{it.ending_analysis}</p>}
                    {unresolved.length > 0 && (
                      <div className="mt-2">
                        <p className="font-medium text-ink">Details left open</p>
                        <ul className="mt-1 list-disc space-y-1 pl-5">
                          {unresolved.map((u, i) => <li key={`${u}-${i}`}>{u}</li>)}
                        </ul>
                      </div>
                    )}
                  </Section>
                )}
                {it.reflection_questions.length > 0 && (
                  <Section title="Questions to reflect on">
                    <ul className="list-disc space-y-1 pl-5">
                      {it.reflection_questions.map((q, i) => <li key={`${q}-${i}`}>{q}</li>)}
                    </ul>
                  </Section>
                )}
                {it.interpretation_note && <p className="text-xs text-muted">{it.interpretation_note}</p>}
                {it.safety_note && <Notice>{it.safety_note}</Notice>}
              </div>
            ) : (
              <EmptyState icon={Moon} title="No reflection yet" text="Your dream summary, themes, symbols and reflection questions will appear here." />
            )}
          </div>
          <p className="mt-4 text-xs text-muted">{it?.disclaimer ?? "Dream interpretation is for entertainment and self-reflection only. It is not medical or psychological advice."}</p>
        </Card>
      </div>
    </div>
  );
}