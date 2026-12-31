import * as webpush from "web-push";
import { db, dbEnabled } from "@/lib/db";
import {
  buildPushPayload, shouldPrunePushError, vapidConfigured,
  type PushContext, type PushKind, type PushLang,
} from "@/lib/push";

/**
 * Web push sender (free VAPID — no paid service).
 * Graceful no-op when DATABASE_URL or VAPID keys are missing (demo mode):
 * every notify* resolves { sent: 0, skipped: true } and never throws, so
 * a push problem can never break a rent mutation. Dead subscriptions
 * (404/410 from the push service) are pruned.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = Record<string, any>;
const d = db as Any; // PushSubscription may not be in a stale local client

export const pushEnabled = () =>
  dbEnabled &&
  vapidConfigured({
    VAPID_PUBLIC_KEY: process.env.VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY,
  });

export const vapidPublicKey = () =>
  pushEnabled() ? (process.env.VAPID_PUBLIC_KEY as string) : null;

let configured = false;
function ensureVapid() {
  if (configured) return;
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT?.trim() || "mailto:admin@varakhata.vercel.app",
    process.env.VAPID_PUBLIC_KEY as string,
    process.env.VAPID_PRIVATE_KEY as string,
  );
  configured = true;
}

export interface PushResult { sent: number; pruned: number; skipped: boolean }

const NOOP: PushResult = { sent: 0, pruned: 0, skipped: true };

async function sendToSubs(subs: Any[], kind: PushKind, ctx: PushContext): Promise<PushResult> {
  if (!pushEnabled() || subs.length === 0) return { ...NOOP, skipped: !pushEnabled() };
  ensureVapid();
  let sent = 0;
  let pruned = 0;
  await Promise.all(subs.map(async (sub) => {
    const payload = buildPushPayload(kind, ctx, (sub.lang === "en" ? "en" : "bn") as PushLang);
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify(payload),
        { TTL: 24 * 3600, urgency: kind === "join-request" ? "high" : "normal" },
      );
      sent++;
    } catch (e: any) {
      if (shouldPrunePushError(e?.statusCode)) {
        pruned++;
        await d.pushSubscription.deleteMany({ where: { endpoint: sub.endpoint } })
          .catch(() => {});
      }
      // Any other push failure is swallowed — rent flow must not break.
    }
  }));
  return { sent, pruned, skipped: false };
}

const safe = async (fn: () => Promise<PushResult>): Promise<PushResult> => {
  if (!pushEnabled()) return NOOP;
  try { return await fn(); } catch { return NOOP; }
};

/** Push to one manager's devices (join requests). */
export const notifyManager = (brokerId: string, kind: PushKind, ctx: PushContext) =>
  safe(async () =>
    sendToSubs(await d.pushSubscription.findMany({ where: { brokerId } }), kind, ctx));

/** Push to specific residents (bill generated, payment approved). */
export const notifyResidents = (tenantIds: string[], kind: PushKind, ctx: PushContext) =>
  safe(async () =>
    tenantIds.length === 0
      ? NOOP
      : sendToSubs(
          await d.pushSubscription.findMany({ where: { tenantId: { in: tenantIds } } }),
          kind, ctx));

/**
 * Push to current residents of the given buildings (announcement,
 * due reminder). Only subscriptions whose resident still lives there —
 * resolved through seats, so ex-residents stop getting building pushes.
 * Optional tenantIds narrows it (e.g. only residents with due > 0).
 */
export const notifyBuildingResidents = (
  buildingIds: string[],
  kind: PushKind,
  ctx: PushContext,
  tenantIds?: string[],
) =>
  safe(async () => {
    if (buildingIds.length === 0) return NOOP;
    const rooms = await db.room.findMany({
      where: { buildingId: { in: buildingIds } }, select: { id: true },
    });
    const seats = await db.seat.findMany({
      where: { roomId: { in: rooms.map((r: Any) => r.id) }, tenantId: { not: null } },
      select: { tenantId: true },
    });
    let ids = seats.map((s: Any) => s.tenantId as string);
    if (tenantIds) ids = ids.filter((id: string) => tenantIds.includes(id));
    if (ids.length === 0) return { sent: 0, pruned: 0, skipped: false };
    return sendToSubs(
      await d.pushSubscription.findMany({ where: { tenantId: { in: ids } } }), kind, ctx);
  });

/** Store/refresh a subscription. Endpoint is the identity (per device). */
export async function saveSubscription(input: {
  endpoint: string; p256dh: string; auth: string;
  brokerId?: string | null; tenantId?: string | null;
  buildingId?: string | null; phone?: string | null;
  lang?: string; userAgent?: string | null;
}) {
  const data = {
    p256dh: input.p256dh, auth: input.auth,
    brokerId: input.brokerId ?? null, tenantId: input.tenantId ?? null,
    buildingId: input.buildingId ?? null, phone: input.phone ?? null,
    lang: input.lang === "en" ? "en" : "bn",
    userAgent: input.userAgent?.slice(0, 300) ?? null,
  };
  return d.pushSubscription.upsert({
    where: { endpoint: input.endpoint },
    create: { endpoint: input.endpoint, ...data },
    update: data,
  });
}

export async function removeSubscription(endpoint: string) {
  const res = await d.pushSubscription.deleteMany({ where: { endpoint } });
  return res.count as number;
}
