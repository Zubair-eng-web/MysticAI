// Each page has its own accent identity. The CSS variables live in globals.css under [data-accent="..."].
const ACCENTS: [string, string][] = [
  ["/dashboard/palm-ai", "palm"],
  ["/dashboard/dream-ai", "dream"],
  ["/dashboard/numerology", "numerology"],
  ["/dashboard/assistant", "assistant"],
  ["/dashboard/reports", "reports"],
  ["/dashboard/history", "history"],
  ["/dashboard/notifications", "notifications"],
  ["/dashboard/profile", "profile"],
  ["/dashboard/privacy", "privacy"],
  ["/dashboard/settings", "settings"],
];

export function accentFor(path: string | null): string {
  if (!path) return "dashboard";
  for (const [prefix, name] of ACCENTS) {
    if (path === prefix || path.startsWith(prefix + "/")) return name;
  }
  return "dashboard";
}