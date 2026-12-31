/**
 * Web push — pure payload / routing / validation logic (no I/O).
 * Shared by the server sender (lib/server/push.ts), the client toggle
 * (components/PushToggle.tsx) and unit tests. Free VAPID push only;
 * no paid service. Bangla is the default resident language.
 */

export type PushLang = "bn" | "en";

export type PushKind =
  | "announcement"
  | "bill-generated"
  | "due-reminder"
  | "join-request"
  | "payment-approved";

export interface PushPayload {
  kind: PushKind;
  title: string;
  body: string;
  /** Same-origin path opened on notification click. */
  url: string;
  /** Replaces an older notification with the same tag instead of stacking. */
  tag: string;
}

export interface PushContext {
  buildingName?: string;
  /** Building join code, e.g. FAISAL01 — resident routing. */
  code?: string | null;
  title?: string;
  body?: string;
  amount?: number;
  due?: number;
  month?: string; // YYYY-MM
  deadlineDay?: number;
  daysLeft?: number;
  residentName?: string;
  room?: string;
}

export const takaText = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;

const MONTHS: Record<PushLang, string[]> = {
  en: ["January", "February", "March", "April", "May", "June", "July",
    "August", "September", "October", "November", "December"],
  bn: ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই",
    "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"],
};

export function monthText(month: string | undefined, lang: PushLang): string {
  const m = /^(\d{4})-(\d{2})$/.exec(month ?? "");
  if (!m) return month ?? "";
  return `${MONTHS[lang][Number(m[2]) - 1]} ${m[1]}`;
}

/** Where a notification click lands. Residents never log in — code page. */
export function pushUrlFor(kind: PushKind, ctx: PushContext): string {
  if (kind === "join-request") return "/dashboard/tenants";
  const code = (ctx.code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  return code ? `/building/${code}` : "/";
}

export function pushTagFor(kind: PushKind, ctx: PushContext): string {
  const code = (ctx.code ?? "varakhata").toLowerCase();
  // One live notification per kind+building (+month for money ones).
  return ctx.month ? `vk-${kind}-${code}-${ctx.month}` : `vk-${kind}-${code}`;
}

export function buildPushPayload(
  kind: PushKind,
  ctx: PushContext,
  lang: PushLang = "bn",
): PushPayload {
  const bn = lang === "bn";
  const building = ctx.buildingName ?? "VaraKhata";
  const month = monthText(ctx.month, lang);
  let title = "VaraKhata";
  let body = "";
  switch (kind) {
    case "announcement":
      title = ctx.title?.trim() || (bn ? `${building} — নতুন ঘোষণা` : `${building} — new announcement`);
      body = ctx.body?.trim() || (bn ? "ব্যবস্থাপকের নতুন নোটিশ এসেছে।" : "Your manager posted a new notice.");
      break;
    case "bill-generated":
      title = bn ? `${month}-এর ভাড়ার বিল তৈরি` : `${month} rent bill is ready`;
      body = bn
        ? `${building}: মোট ${takaText(ctx.amount ?? 0)}${ctx.deadlineDay ? `, ${ctx.deadlineDay} তারিখের মধ্যে দিন` : ""}।`
        : `${building}: total ${takaText(ctx.amount ?? 0)}${ctx.deadlineDay ? `, please pay by the ${ctx.deadlineDay}th` : ""}.`;
      break;
    case "due-reminder":
      title = bn ? "ভাড়া বাকি আছে" : "Rent still due";
      body = bn
        ? `${building}: ${month}-এর ${takaText(ctx.due ?? 0)} বাকি${ctx.daysLeft != null ? `, আর ${ctx.daysLeft} দিন বাকি` : ""}।`
        : `${building}: ${takaText(ctx.due ?? 0)} due for ${month}${ctx.daysLeft != null ? `, ${ctx.daysLeft} day(s) left` : ""}.`;
      break;
    case "join-request":
      title = bn ? "নতুন বাসিন্দার আবেদন" : "New resident join request";
      body = bn
        ? `${ctx.residentName ?? "একজন"} ${building}${ctx.room ? `, রুম ${ctx.room}` : ""}-এ যোগ দিতে চান। যাচাই করে approve করুন।`
        : `${ctx.residentName ?? "Someone"} wants to join ${building}${ctx.room ? `, room ${ctx.room}` : ""}. Review and approve.`;
      break;
    case "payment-approved":
      title = bn ? "পেমেন্ট approve হয়েছে ✓" : "Payment approved ✓";
      body = bn
        ? `${building}: ${takaText(ctx.amount ?? 0)} পেমেন্ট গৃহীত হয়েছে${ctx.due != null && ctx.due > 0 ? `, আর ${takaText(ctx.due)} বাকি` : "। ধন্যবাদ!"}`
        : `${building}: ${takaText(ctx.amount ?? 0)} received${ctx.due != null && ctx.due > 0 ? `, ${takaText(ctx.due)} still due` : ". Thank you!"}`;
      break;
  }
  return { kind, title, body, url: pushUrlFor(kind, ctx), tag: pushTagFor(kind, ctx) };
}

/* --------------------------- subscription shape --------------------------- */

export interface PushSubscriptionJson {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

const B64URL = /^[A-Za-z0-9_-]+={0,2}$/;

/** Validate a browser PushSubscription.toJSON() before storing it. */
export function isValidSubscription(x: unknown): x is PushSubscriptionJson {
  if (!x || typeof x !== "object") return false;
  const s = x as Record<string, unknown>;
  const keys = s.keys as Record<string, unknown> | undefined;
  if (typeof s.endpoint !== "string" || !s.endpoint.startsWith("https://")) return false;
  if (s.endpoint.length > 1024) return false;
  if (!keys || typeof keys.p256dh !== "string" || typeof keys.auth !== "string") return false;
  // p256dh is a 65-byte EC point (~87 b64url chars); auth is 16 bytes (~22).
  return (
    B64URL.test(keys.p256dh) && keys.p256dh.length >= 80 && keys.p256dh.length <= 120 &&
    B64URL.test(keys.auth) && keys.auth.length >= 16 && keys.auth.length <= 40
  );
}

/** VAPID public key (base64url) -> Uint8Array for pushManager.subscribe. */
export function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Push service says the subscription is gone — delete it, don't retry. */
export const shouldPrunePushError = (statusCode: number | undefined) =>
  statusCode === 404 || statusCode === 410;

/** Both keys present and plausibly sized (public ~87 chars, private ~43). */
export function vapidConfigured(env: {
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
}): boolean {
  const pub = env.VAPID_PUBLIC_KEY?.trim() ?? "";
  const priv = env.VAPID_PRIVATE_KEY?.trim() ?? "";
  return B64URL.test(pub) && pub.length >= 80 && B64URL.test(priv) && priv.length >= 40;
}

/**
 * Automatic due reminder: fires 2 days and 1 day before the building's
 * deadline day (and on the day itself if still unpaid). Returns days left,
 * or null when today is not a reminder day.
 */
export function dueReminderDaysLeft(deadlineDay: number, today: Date): number | null {
  const day = today.getDate();
  const left = deadlineDay - day;
  return left === 2 || left === 1 || left === 0 ? left : null;
}
