"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { BookOpen, Info, Moon, Sparkles } from "lucide-react";
import { Field } from "@/components/auth/field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { dreamSchema, type DreamValues } from "@/lib/schemas";

const selectClass = "h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none focus:border-primary";

export function DreamView() {
  const [notice, setNotice] = useState("");
  const { register, handleSubmit, formState: { errors } } = useForm<DreamValues>({
    resolver: zodResolver(dreamSchema),
    defaultValues: { language: "en", category: "" },
  });

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-bold text-ink md:text-3xl">Dream AI</h1>
      <p className="mt-1 text-muted">Describe a dream to explore its symbols and themes. This is reflection, not diagnosis.</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <Card interactive={false} className="lg:col-span-2">
          <form noValidate onSubmit={handleSubmit(() => setNotice("The AI service is not connected yet. Dream analysis will be added in Phase 7."))} className="space-y-4">
            <Field label="Dream title" error={errors.title} {...register("title")} />
            <div>
              <label htmlFor="description" className="mb-1.5 block text-sm font-medium text-ink">Description</label>
              <textarea
                id="description"
                rows={6}
                aria-invalid={errors.description ? true : undefined}
                {...register("description")}
                className={`w-full rounded-xl border bg-white px-3.5 py-3 text-sm text-ink outline-none focus:border-primary ${errors.description ? "border-danger" : "border-line"}`}
              />
              {errors.description && <p role="alert" className="mt-1 text-xs text-danger">{errors.description.message}</p>}
            </div>
            <Field label="Dream date" type="date" error={errors.dreamDate} {...register("dreamDate")} />
            <Field label="Emotions (optional)" placeholder="e.g. anxious, curious" error={errors.emotions} {...register("emotions")} />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="category" className="mb-1.5 block text-sm font-medium text-ink">Category</label>
                <select id="category" {...register("category")} className={selectClass}>
                  <option value="">None</option>
                  <option value="recurring">Recurring</option>
                  <option value="lucid">Lucid</option>
                  <option value="nightmare">Nightmare</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label htmlFor="language" className="mb-1.5 block text-sm font-medium text-ink">Language</label>
                <select id="language" {...register("language")} className={selectClass}>
                  <option value="en">English</option>
                  <option value="ur">Urdu</option>
                  <option value="roman-ur">Roman Urdu</option>
                  <option value="sd">Sindhi</option>
                </select>
              </div>
            </div>
            {notice && (
              <p role="status" className="flex items-start gap-2 rounded-lg bg-lavender px-3 py-2 text-sm text-primary">
                <Info size={16} className="mt-0.5 shrink-0" />{notice}
              </p>
            )}
            <Button type="submit" className="w-full"><Sparkles size={16} />Interpret dream</Button>
          </form>
        </Card>

        <div className="space-y-6 lg:col-span-3">
          <Card interactive={false}>
            <h2 className="flex items-center gap-2 font-bold text-ink"><Moon size={18} className="text-primary" />Interpretation</h2>
            <div className="mt-4">
              <EmptyState icon={Moon} title="No interpretation yet" text="Themes, emotions, symbols and reflection questions will appear here." />
            </div>
          </Card>
          <Card interactive={false}>
            <h2 className="flex items-center gap-2 font-bold text-ink"><BookOpen size={18} className="text-primary" />Dream journal</h2>
            <div className="mt-4">
              <EmptyState icon={BookOpen} title="Your journal is empty" text="Saved dreams will be listed here, with search and recurring-theme tracking." />
            </div>
          </Card>
          <p className="text-xs text-muted">Dream interpretation is for entertainment and self-reflection. It is not medical or psychological advice.</p>
        </div>
      </div>
    </div>
  );
}
