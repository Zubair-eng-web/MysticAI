const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8100";

export type User = {
  id: string;
  email: string;
  full_name: string;
  role: string;
  preferred_language: string;
  date_format: string;
  email_verified?: boolean;
  created_at: string;
};

type AuthResult = { access_token: string; user: User };

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

let accessToken: string | null = null;
let refreshing: Promise<User | null> | null = null;

async function errorMessage(res: Response): Promise<string> {
  try {
    const body = await res.json();
    if (typeof body.detail === "string") return body.detail;
    if (Array.isArray(body.detail) && body.detail[0]?.msg) {
      return String(body.detail[0].msg).replace(/^Value error, /, "");
    }
  } catch {
    // ignore
  }
  return "Something went wrong. Please try again.";
}

async function post(path: string, body?: unknown): Promise<Response> {
  try {
    return await fetch(`${API_URL}/api/v1${path}`, {
      method: "POST",
      credentials: "include",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Cannot reach the server. Is the backend running?", 0);
  }
}

async function authCall(path: string, body: unknown): Promise<User> {
  const res = await post(path, body);
  if (!res.ok) throw new ApiError(await errorMessage(res), res.status);
  const data = (await res.json()) as AuthResult;
  accessToken = data.access_token;
  return data.user;
}

export function login(email: string, password: string): Promise<User> {
  return authCall("/auth/login", { email, password });
}

export function register(fullName: string, email: string, password: string): Promise<User> {
  return authCall("/auth/register", { full_name: fullName, email, password });
}

export async function logout(): Promise<void> {
  try {
    await post("/auth/logout");
  } finally {
    accessToken = null;
  }
}

// Shares one in-flight request, so React dev double-effects cannot burn the refresh token twice.
export function refreshSession(): Promise<User | null> {
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const res = await post("/auth/refresh");
        if (!res.ok) {
          accessToken = null;
          return null;
        }
        const data = (await res.json()) as AuthResult;
        accessToken = data.access_token;
        return data.user;
      } catch {
        return null;
      } finally {
        refreshing = null;
      }
    })();
  }
  return refreshing;
}

export async function apiFetch(path: string, init: RequestInit = {}, retry = true): Promise<Response> {
  const headers = new Headers(init.headers);
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  const res = await fetch(`${API_URL}/api/v1${path}`, { ...init, headers, credentials: "include" });
  if (res.status === 401 && retry) {
    const user = await refreshSession();
    if (user) return apiFetch(path, init, false);
  }
  return res;
}

export type NumberInsight = {
  number: number;
  is_master: boolean;
  title: string;
  keywords: string[];
  summary: string;
};

export type NumerologyResult = {
  life_path: NumberInsight;
  destiny: NumberInsight;
  soul_urge: NumberInsight;
  personality: NumberInsight;
  birthday: NumberInsight;
  personal_year: NumberInsight;
  target_year: number;
  disclaimer: string;
};

export async function calculateNumerology(input: { fullName: string; birthDate: string }): Promise<NumerologyResult> {
  let res: Response;
  try {
    res = await apiFetch("/numerology/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ full_name: input.fullName, birth_date: input.birthDate }),
    });
  } catch {
    throw new ApiError("Cannot reach the server. Is the backend running?", 0);
  }
  if (!res.ok) throw new ApiError(await errorMessage(res), res.status);
  return (await res.json()) as NumerologyResult;
}

export type DreamResult = {
  id: string;
  title: string;
  dream_date: string;
  category: string;
  language: string;
  created_at: string;
  interpretation: {
    summary: string;
    themes: string[];
    symbols: { symbol: string; meaning: string }[];
    emotions_reflection: string;
    reflection_questions: string[];
    safety_note: string;
    disclaimer: string;
  };
};

export async function interpretDream(input: {
  title: string;
  description: string;
  dreamDate: string;
  emotions?: string;
  category: string;
  language: string;
}): Promise<DreamResult> {
  let res: Response;
  try {
    res = await apiFetch("/dreams/interpret", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: input.title,
        description: input.description,
        dream_date: input.dreamDate,
        emotions: input.emotions || null,
        category: input.category,
        language: input.language,
      }),
    });
  } catch {
    throw new ApiError("Cannot reach the server. Is the backend running?", 0);
  }
  if (!res.ok) throw new ApiError(await errorMessage(res), res.status);
  return (await res.json()) as DreamResult;
}


export type PalmLine = {
  key: string;
  title: string;
  status: "clear" | "faint" | "uncertain";
  text: string;
  extent: number;
  ink: number;
};

export type PalmResultData = {
  element: { key: string; title: string; keywords: string[]; summary: string };
  traits: { title: string; text: string }[];
  reflection_questions: string[];
  features: { palm_ratio: number; finger_ratio: number; hand_size: number };
  quality: { brightness: number; sharpness: number };
  lines?: PalmLine[];
  image_stored: boolean;
  disclaimer: string;
};

export type PalmReading = {
  id: string;
  hand_side: "left" | "right";
  result: PalmResultData;
  created_at: string;
};

export async function analyzePalm(image: Blob, handSide: "left" | "right"): Promise<PalmReading> {
  const form = new FormData();
  form.append("file", image, "palm.jpg");
  form.append("hand_side", handSide);
  let res: Response;
  try {
    res = await apiFetch("/palm/analyze", { method: "POST", body: form });
  } catch {
    throw new ApiError("Cannot reach the server. Is the backend running?", 0);
  }
  if (!res.ok) throw new ApiError(await errorMessage(res), res.status);
  return (await res.json()) as PalmReading;
}

export async function listPalmReadings(): Promise<PalmReading[]> {
  const res = await apiFetch("/palm/readings");
  if (!res.ok) throw new ApiError(await errorMessage(res), res.status);
  return (await res.json()) as PalmReading[];
}

export async function deletePalmReading(id: string): Promise<void> {
  const res = await apiFetch(`/palm/readings/${id}`, { method: "DELETE" });
  if (!res.ok) throw new ApiError(await errorMessage(res), res.status);
}

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
};

export type ChatSessionInfo = {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
};

export type ChatReply = {
  session_id: string;
  title: string;
  user_message: ChatMessage;
  assistant_message: ChatMessage;
};

export async function sendChatMessage(message: string, sessionId: string | null): Promise<ChatReply> {
  let res: Response;
  try {
    res = await apiFetch("/assistant/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, session_id: sessionId }),
    });
  } catch {
    throw new ApiError("Cannot reach the server. Is the backend running?", 0);
  }
  if (!res.ok) throw new ApiError(await errorMessage(res), res.status);
  return (await res.json()) as ChatReply;
}

export async function listChatSessions(): Promise<ChatSessionInfo[]> {
  const res = await apiFetch("/assistant/sessions");
  if (!res.ok) throw new ApiError(await errorMessage(res), res.status);
  return (await res.json()) as ChatSessionInfo[];
}

export async function getChatSession(id: string): Promise<ChatSessionInfo & { messages: ChatMessage[] }> {
  const res = await apiFetch(`/assistant/sessions/${id}`);
  if (!res.ok) throw new ApiError(await errorMessage(res), res.status);
  return (await res.json()) as ChatSessionInfo & { messages: ChatMessage[] };
}

export async function deleteChatSession(id: string): Promise<void> {
  const res = await apiFetch(`/assistant/sessions/${id}`, { method: "DELETE" });
  if (!res.ok) throw new ApiError(await errorMessage(res), res.status);
}

// ---- Reports, history, notifications (Phase 10) ----
const JSON_HEADERS = { "Content-Type": "application/json" };

async function apiCall(path: string, init: RequestInit = {}): Promise<Response> {
  try {
    return await apiFetch(path, init);
  } catch {
    throw new ApiError("Cannot reach the server. Is the backend running?", 0);
  }
}

async function jsonOf<T>(res: Response): Promise<T> {
  if (!res.ok) throw new ApiError(await errorMessage(res), res.status);
  return (await res.json()) as T;
}

async function okOrThrow(res: Response): Promise<void> {
  if (!res.ok) throw new ApiError(await errorMessage(res), res.status);
}

export type ReportSection = { heading: string; paragraphs: string[]; bullets: string[] };

export type ReportItem = {
  id: string;
  kind: "palm" | "dream" | "numerology";
  title: string;
  content: { subtitle: string; sections: ReportSection[]; disclaimer: string };
  created_at: string;
};

export async function createNumerologyReport(fullName: string, birthDate: string): Promise<ReportItem> {
  const res = await apiCall("/reports/numerology", {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify({ full_name: fullName, birth_date: birthDate }),
  });
  return jsonOf<ReportItem>(res);
}

export async function createReportFrom(kind: "dream" | "palm", sourceId: string): Promise<ReportItem> {
  const res = await apiCall(`/reports/${kind}`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify({ source_id: sourceId }),
  });
  return jsonOf<ReportItem>(res);
}

export async function listReports(): Promise<ReportItem[]> {
  return jsonOf<ReportItem[]>(await apiCall("/reports"));
}

export async function deleteReport(id: string): Promise<void> {
  await okOrThrow(await apiCall(`/reports/${id}`, { method: "DELETE" }));
}

export async function downloadReportPdf(id: string): Promise<Blob> {
  const res = await apiCall(`/reports/${id}/pdf`);
  if (!res.ok) throw new ApiError(await errorMessage(res), res.status);
  return res.blob();
}

export async function listDreams(): Promise<DreamResult[]> {
  return jsonOf<DreamResult[]>(await apiCall("/dreams"));
}

export async function deleteDream(id: string): Promise<void> {
  await okOrThrow(await apiCall(`/dreams/${id}`, { method: "DELETE" }));
}

export type HistoryItem = {
  kind: "palm" | "dream" | "numerology" | "chat";
  id: string;
  title: string;
  subtitle: string;
  created_at: string;
};

export async function listHistory(kind: string, query: string): Promise<HistoryItem[]> {
  const params = new URLSearchParams({ kind });
  if (query) params.set("q", query);
  return jsonOf<HistoryItem[]>(await apiCall(`/history?${params.toString()}`));
}

export type NotificationItem = {
  id: string;
  kind: string;
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
};

export async function listNotifications(): Promise<NotificationItem[]> {
  return jsonOf<NotificationItem[]>(await apiCall("/notifications"));
}

export async function getUnreadCount(): Promise<number> {
  const data = await jsonOf<{ count: number }>(await apiCall("/notifications/unread-count"));
  return data.count;
}

export async function markNotificationRead(id: string): Promise<NotificationItem> {
  return jsonOf<NotificationItem>(await apiCall(`/notifications/${id}/read`, { method: "POST" }));
}

export async function markAllNotificationsRead(): Promise<void> {
  await okOrThrow(await apiCall("/notifications/read-all", { method: "POST" }));
}

export async function deleteNotification(id: string): Promise<void> {
  await okOrThrow(await apiCall(`/notifications/${id}`, { method: "DELETE" }));
}
export type PalmDetectOptions = {
  mode?: "fast" | "full";
  includeImage?: boolean;
  handSide?: "left" | "right";
  save?: boolean;
  signal?: AbortSignal;
};

export async function detectPalm(image: Blob, opts: PalmDetectOptions = {}): Promise<import("@/lib/palm-detect-types").PalmDetectResult> {
  const form = new FormData();
  form.append("file", image, "palm.jpg");
  form.append("hand_side", opts.handSide ?? "right");
  form.append("mode", opts.mode ?? "full");
  form.append("include_image", String(opts.includeImage ?? true));
  form.append("save", String(opts.save ?? false));
  let res: Response;
  try {
    res = await apiFetch("/palm/detect", { method: "POST", body: form, signal: opts.signal });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError("Cannot reach the server. Is the backend running?", 0);
  }
  if (!res.ok) throw new ApiError(await errorMessage(res), res.status);
  return (await res.json()) as import("@/lib/palm-detect-types").PalmDetectResult;
}

// ---- Admin, feedback, privacy (Phase 11) ----
export type AdminOverview = {
  users: { total: number; active: number; admins: number; new_7d: number };
  content: { dreams: number; palm: number; chats: number; reports: number };
  feedback_new: number;
};

export type AdminAnalytics = {
  days: string[];
  series: Record<string, { date: string; count: number }[]>;
  totals: Record<string, number>;
};

export type HealthCheck = { name: string; ok: boolean; detail: string };
export type SystemHealth = { ok: boolean; checks: HealthCheck[]; uptime_seconds: number; app: string };

export type AdminUser = {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
};

export type AdminFeedback = {
  id: string;
  kind: string;
  message: string;
  status: "new" | "reviewed";
  user_email: string | null;
  created_at: string;
};

export async function getAdminOverview(): Promise<AdminOverview> {
  return jsonOf<AdminOverview>(await apiCall("/admin/overview"));
}

export async function getAdminAnalytics(days = 14): Promise<AdminAnalytics> {
  return jsonOf<AdminAnalytics>(await apiCall(`/admin/analytics?days=${days}`));
}

export async function getSystemHealth(): Promise<SystemHealth> {
  return jsonOf<SystemHealth>(await apiCall("/admin/system-health"));
}

export async function listAdminUsers(q: string): Promise<AdminUser[]> {
  return jsonOf<AdminUser[]>(await apiCall(`/admin/users?q=${encodeURIComponent(q)}`));
}

export async function updateAdminUser(id: string, patch: { role?: "user" | "admin"; is_active?: boolean }): Promise<AdminUser> {
  const res = await apiCall(`/admin/users/${id}`, { method: "PATCH", headers: JSON_HEADERS, body: JSON.stringify(patch) });
  return jsonOf<AdminUser>(res);
}

export async function listAdminFeedback(status: "all" | "new" | "reviewed"): Promise<AdminFeedback[]> {
  return jsonOf<AdminFeedback[]>(await apiCall(`/admin/feedback?status=${status}`));
}

export async function setFeedbackStatus(id: string, status: "new" | "reviewed"): Promise<AdminFeedback> {
  const res = await apiCall(`/admin/feedback/${id}`, { method: "PATCH", headers: JSON_HEADERS, body: JSON.stringify({ status }) });
  return jsonOf<AdminFeedback>(res);
}

export async function deleteAdminFeedback(id: string): Promise<void> {
  await okOrThrow(await apiCall(`/admin/feedback/${id}`, { method: "DELETE" }));
}

export async function sendFeedback(kind: "bug" | "idea" | "other", message: string): Promise<void> {
  const res = await apiCall("/feedback", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ kind, message }) });
  await okOrThrow(res);
}

export async function exportMyData(): Promise<Blob> {
  const res = await apiCall("/privacy/export");
  if (!res.ok) throw new ApiError(await errorMessage(res), res.status);
  return res.blob();
}

export async function deleteMyData(): Promise<void> {
  const res = await apiCall("/privacy/data", { method: "DELETE", headers: JSON_HEADERS, body: JSON.stringify({ confirm: "DELETE" }) });
  await okOrThrow(res);
}

export async function deleteMyAccount(): Promise<void> {
  const res = await apiCall("/privacy/account", { method: "DELETE", headers: JSON_HEADERS, body: JSON.stringify({ confirm: "DELETE" }) });
  await okOrThrow(res);
  try {
    await logout();
  } catch {
    // account is already gone, nothing to revoke
  }
}

// ---- Account security (Phase 12) ----
export async function getMe(): Promise<User> {
  return jsonOf<User>(await apiCall("/auth/me"));
}

export async function verifyEmail(token: string): Promise<void> {
  const res = await apiCall("/auth/verify-email", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ token }) });
  await okOrThrow(res);
}

export async function resendVerification(): Promise<"sent" | "already_verified"> {
  const data = await jsonOf<{ status: "sent" | "already_verified" }>(await apiCall("/auth/resend-verification", { method: "POST" }));
  return data.status;
}

export async function forgotPassword(email: string): Promise<void> {
  const res = await apiCall("/auth/forgot-password", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ email }) });
  await okOrThrow(res);
}

export async function resetPassword(token: string, password: string): Promise<void> {
  const res = await apiCall("/auth/reset-password", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ token, password }) });
  await okOrThrow(res);
}