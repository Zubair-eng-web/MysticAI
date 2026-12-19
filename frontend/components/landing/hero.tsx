"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Hand, Hash, Moon } from "lucide-react";
import { Button } from "@/components/ui/button";

const chips = [
  { Icon: Hand, className: "left-2 top-10", delay: 0 },
  { Icon: Moon, className: "right-4 top-24", delay: 0.8 },
  { Icon: Hash, className: "bottom-10 left-16", delay: 1.6 },
];

export function Hero() {
  const reduce = useReducedMotion();
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-20 md:grid-cols-2 md:py-28">
      <div>
        <p className="inline-block rounded-full bg-lavender px-3 py-1 text-xs font-semibold text-primary">
          Discover Patterns. Explore Yourself.
        </p>
        <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-6xl">
          Discover More About Yourself with <span className="text-primary">AI</span>
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted">
          Explore palm patterns, understand your dreams, and discover numerology insights through one intelligent platform.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button href="/register" size="lg">Get Started</Button>
          <Button href="#how-it-works" variant="outline" size="lg">Explore Features</Button>
        </div>
        <p className="mt-4 text-xs text-muted">For entertainment and self-reflection only.</p>
      </div>

      <div className="relative mx-auto h-72 w-72 sm:h-96 sm:w-96" aria-hidden="true">
        <svg viewBox="0 0 200 200" className="h-full w-full">
          <circle cx="100" cy="100" r="92" fill="#F3EFFF" />
          <circle cx="100" cy="100" r="70" fill="none" stroke="#6D4AFF" strokeOpacity="0.25" strokeDasharray="4 6" />
          <circle cx="100" cy="100" r="46" fill="none" stroke="#D6B36A" strokeOpacity="0.6" />
          <circle cx="100" cy="100" r="8" fill="#6D4AFF" />
        </svg>
        {chips.map(({ Icon, className, delay }, i) => (
          <motion.span
            key={i}
            className={`absolute flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-white text-primary shadow-card ${className}`}
            animate={reduce ? undefined : { y: [0, -10, 0] }}
            transition={{ duration: 4, repeat: Infinity, delay, ease: "easeInOut" }}
          >
            <Icon size={24} />
          </motion.span>
        ))}
      </div>
    </section>
  );
}
