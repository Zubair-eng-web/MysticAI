"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Field } from "@/components/auth/field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { passwordSchema, profileSchema, type PasswordValues, type ProfileValues } from "@/lib/schemas";

const selectClass = "h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none focus:border-primary";

export function ProfileView() {
  const [profileNotice, setProfileNotice] = useState("");
  const [passNotice, setPassNotice] = useState("");
  const profile = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), defaultValues: { language: "en", dateFormat: "DD/MM/YYYY" } });
  const pass = useForm<PasswordValues>({ resolver: zodResolver(passwordSchema) });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink md:text-3xl">Profile</h1>
        <p className="mt-1 text-muted">Manage your personal details and password.</p>
      </div>

      <Card interactive={false}>
        <h2 className="font-bold text-ink">Personal details</h2>
        <form noValidate onSubmit={profile.handleSubmit(() => setProfileNotice("Backend is not connected yet. Profile saving will work after Phase 5."))} className="mt-4 space-y-4">
          <Field label="Full name" autoComplete="name" error={profile.formState.errors.fullName} {...profile.register("fullName")} />
          <Field label="Email" type="email" autoComplete="email" error={profile.formState.errors.email} {...profile.register("email")} />
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="language" className="mb-1.5 block text-sm font-medium text-ink">Preferred language</label>
              <select id="language" {...profile.register("language")} className={selectClass}>
                <option value="en">English</option>
                <option value="ur">Urdu</option>
                <option value="roman-ur">Roman Urdu</option>
                <option value="sd">Sindhi</option>
              </select>
            </div>
            <div>
              <label htmlFor="dateFormat" className="mb-1.5 block text-sm font-medium text-ink">Date format</label>
              <select id="dateFormat" {...profile.register("dateFormat")} className={selectClass}>
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              </select>
            </div>
          </div>
          {profileNotice && <Notice>{profileNotice}</Notice>}
          <Button type="submit">Save changes</Button>
        </form>
      </Card>

      <Card interactive={false}>
        <h2 className="font-bold text-ink">Change password</h2>
        <form noValidate onSubmit={pass.handleSubmit(() => setPassNotice("Backend is not connected yet. Password change will work after Phase 5."))} className="mt-4 space-y-4">
          <Field label="Current password" type="password" autoComplete="current-password" error={pass.formState.errors.currentPassword} {...pass.register("currentPassword")} />
          <Field label="New password" type="password" autoComplete="new-password" error={pass.formState.errors.newPassword} {...pass.register("newPassword")} />
          <Field label="Confirm new password" type="password" autoComplete="new-password" error={pass.formState.errors.confirmPassword} {...pass.register("confirmPassword")} />
          {passNotice && <Notice>{passNotice}</Notice>}
          <Button type="submit">Update password</Button>
        </form>
      </Card>
    </div>
  );
}
