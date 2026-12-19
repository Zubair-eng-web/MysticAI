import {
  Bell, Cpu, FileText, Hand, Hash, History, Languages, Lock,
  MessageCircle, Moon, ShieldCheck, Sparkles, Trash2, Upload,
} from "lucide-react";

export const modules = [
  { icon: Hand, title: "Palm AI", text: "Upload a palm image for a computer-vision based reflection. Uncertain observations are clearly marked." },
  { icon: Moon, title: "Dream AI", text: "Explore the symbols, emotions and recurring themes in your dreams in English, Urdu, Roman Urdu or Sindhi." },
  { icon: Hash, title: "Numerology AI", text: "Calculate your core numbers with transparent, step-by-step math." },
];

export const steps = [
  { icon: Upload, title: "Share your input", text: "Upload a palm image, describe a dream, or enter your name and date of birth." },
  { icon: Cpu, title: "We analyse it", text: "Computer vision, deterministic calculations and AI work together on your input." },
  { icon: FileText, title: "Read your report", text: "Get a structured report with findings, confidence and reflection prompts." },
];

export const platformFeatures = [
  { icon: MessageCircle, title: "MysticAI Assistant", text: "Ask questions and get explanations of your reports." },
  { icon: FileText, title: "PDF Reports", text: "Download and keep your reports." },
  { icon: History, title: "Saved History", text: "Search and manage everything you saved." },
  { icon: Languages, title: "Multilingual", text: "English, Urdu, Roman Urdu and Sindhi." },
  { icon: Bell, title: "Notifications", text: "Know when your analysis is ready." },
  { icon: Sparkles, title: "Daily Reflection", text: "A gentle prompt based on your own saved data." },
];

export const privacyPoints = [
  { icon: Lock, title: "Private by default", text: "Your images and reports are only visible to you." },
  { icon: Trash2, title: "You control your data", text: "Export or delete your data at any time." },
  { icon: ShieldCheck, title: "Secure accounts", text: "Hashed passwords and server-side access checks." },
];

export const faqs = [
  { q: "Is MysticAI scientifically accurate?", a: "No. Palmistry, numerology and dream interpretation are for entertainment and self-reflection. They are not scientifically validated and cannot predict your future." },
  { q: "Can it diagnose health conditions?", a: "No. MysticAI never gives medical or psychological diagnoses. If you are worried about your health, please talk to a qualified professional." },
  { q: "How are numerology numbers calculated?", a: "By deterministic code using a documented convention, not by an AI guess. The steps are shown in every result." },
  { q: "What happens to my palm image?", a: "It is stored privately for your account, and you can delete it whenever you like." },
  { q: "Does Palm AI see every line on my hand?", a: "Not always. If a feature cannot be detected reliably, the report says so instead of inventing it." },
];
