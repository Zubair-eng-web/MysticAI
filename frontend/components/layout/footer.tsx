import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto max-w-6xl px-5 py-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row">
          <div className="max-w-sm">
            <p className="font-display text-lg font-bold text-ink">MysticAI</p>
            <p className="mt-2 text-sm text-muted">
              Discover Patterns. Explore Yourself. Understand Your Dreams.
            </p>
          </div>
          <div className="flex gap-6 text-sm text-muted">
            <Link href="/features" className="hover:text-primary">Features</Link>
            <Link href="/about" className="hover:text-primary">About</Link>
            <Link href="/privacy" className="hover:text-primary">Privacy</Link>
            <Link href="/terms" className="hover:text-primary">Terms</Link>
          </div>
        </div>
        <p className="mt-8 border-t border-line pt-6 text-xs text-muted">
          MysticAI is for entertainment and self-reflection only. It does not predict the future,
          and it is not medical or psychological advice.
        </p>
      </div>
    </footer>
  );
}
