import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/landing/reveal";
import { modules, steps, platformFeatures, privacyPoints } from "@/lib/content";
import type { ReactNode } from "react";

export function SectionHeading({ title, text }: { title: string; text?: string }) {
  return (
    <div className="mx-auto mb-10 max-w-2xl text-center">
      <h2 className="text-3xl font-bold tracking-tight text-ink">{title}</h2>
      {text && <p className="mt-3 text-muted">{text}</p>}
    </div>
  );
}

function Band({ id, tint, children }: { id?: string; tint?: boolean; children: ReactNode }) {
  return (
    <section id={id} className={tint ? "bg-surface py-20" : "py-20"}>
      <div className="mx-auto max-w-6xl px-5">{children}</div>
    </section>
  );
}

export function Intro() {
  return (
    <Band>
      <Reveal>
        <SectionHeading
          title="One platform for self-discovery"
          text="MysticAI brings palm image analysis, dream interpretation, numerology and a conversational assistant together, with honest limits and clear confidence information."
        />
      </Reveal>
    </Band>
  );
}

export function FeatureCards() {
  return (
    <Band tint>
      <SectionHeading title="Three intelligent modules" />
      <div className="grid gap-5 md:grid-cols-3">
        {modules.map(({ icon: Icon, title, text }, i) => (
          <Reveal key={title} delay={i * 0.08}>
            <Card className="h-full">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-lavender text-primary"><Icon size={22} /></span>
              <h3 className="mt-4 text-lg font-bold text-ink">{title}</h3>
              <p className="mt-2 text-sm text-muted">{text}</p>
            </Card>
          </Reveal>
        ))}
      </div>
    </Band>
  );
}

export function HowItWorks() {
  return (
    <Band id="how-it-works">
      <SectionHeading title="How it works" text="Three simple steps from input to report." />
      <div className="grid gap-5 md:grid-cols-3">
        {steps.map(({ icon: Icon, title, text }, i) => (
          <Reveal key={title} delay={i * 0.08}>
            <div className="rounded-card border border-line p-6">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">{i + 1}</span>
              <h3 className="mt-4 flex items-center gap-2 font-bold text-ink"><Icon size={18} className="text-primary" />{title}</h3>
              <p className="mt-2 text-sm text-muted">{text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </Band>
  );
}

export function PlatformFeatures() {
  return (
    <Band tint>
      <SectionHeading title="Everything you need, in one place" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {platformFeatures.map(({ icon: Icon, title, text }) => (
          <Reveal key={title}>
            <Card className="h-full p-5">
              <Icon size={20} className="text-primary" />
              <h3 className="mt-3 font-semibold text-ink">{title}</h3>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </Card>
          </Reveal>
        ))}
      </div>
    </Band>
  );
}

export function AssistantIntro() {
  return (
    <Band>
      <Reveal>
        <div className="rounded-card border border-line bg-lavender p-8 text-center md:p-12">
          <h2 className="text-3xl font-bold text-ink">Meet the MysticAI Assistant</h2>
          <p className="mx-auto mt-3 max-w-2xl text-muted">
            Ask about a palm, dream or numerology report and get a clear explanation. It only uses your saved reports when you allow it.
          </p>
        </div>
      </Reveal>
    </Band>
  );
}

export function ExampleReports() {
  const samples = [
    { name: "Numerology", lines: ["Date of birth: 1995-08-14", "Life Path Number: 1", "Steps: 1+9+9+5 = 24, 0+8 = 8, 1+4 = 5, 24+8+5 = 37, 3+7 = 10, 1+0 = 1"] },
    { name: "Palm", lines: ["Hand: right", "Heart line: visible, confidence medium", "Fate line: not reliably detected"] },
    { name: "Dream", lines: ["Themes: water, falling", "Emotions mentioned: anxious, curious", "Reflection: what feels unsteady right now?"] },
  ];
  return (
    <Band tint>
      <SectionHeading title="Example reports" text="Illustrative samples only. They are not real user data." />
      <div className="grid gap-5 md:grid-cols-3">
        {samples.map((s) => (
          <Reveal key={s.name}>
            <Card className="h-full">
              <span className="rounded-full bg-lavender px-2.5 py-1 text-xs font-semibold text-primary">Sample</span>
              <h3 className="mt-3 font-bold text-ink">{s.name} report</h3>
              <ul className="mt-3 space-y-2 text-sm text-muted">
                {s.lines.map((l) => <li key={l}>{l}</li>)}
              </ul>
            </Card>
          </Reveal>
        ))}
      </div>
    </Band>
  );
}

export function PrivacySection() {
  return (
    <Band>
      <SectionHeading title="Privacy and security" />
      <div className="grid gap-5 md:grid-cols-3">
        {privacyPoints.map(({ icon: Icon, title, text }) => (
          <Reveal key={title}>
            <div className="rounded-card border border-line p-6">
              <Icon size={22} className="text-primary" />
              <h3 className="mt-3 font-bold text-ink">{title}</h3>
              <p className="mt-2 text-sm text-muted">{text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </Band>
  );
}

export function CtaSection() {
  return (
    <Band tint>
      <Reveal>
        <div className="text-center">
          <h2 className="text-3xl font-bold text-ink">Ready to explore?</h2>
          <p className="mt-3 text-muted">Create a free account and try your first analysis.</p>
          <div className="mt-6"><Button href="/register" size="lg">Get Started</Button></div>
        </div>
      </Reveal>
    </Band>
  );
}
