"use client";

import { useAuth } from "@/components/auth/auth-provider";

export function Welcome() {
  const { user } = useAuth();
  const first = user?.full_name.split(" ")[0];
  return (
    <h1 className="text-2xl font-bold text-ink md:text-3xl">
      {first ? `Welcome, ${first}` : "Welcome to MysticAI"}
    </h1>
  );
}
