import { NextResponse } from "next/server";
import { dbEnabled } from "@/lib/db";
import { pushEnabled } from "@/lib/server/push";
import { sendDueReminders } from "@/lib/server/workspace";

export const dynamic = "force-dynamic";

/**
 * GET /api/cron/due-reminders — daily Vercel cron (see vercel.json).
 * Pushes residents whose building deadline is 2 days / 1 day away or
 * today and who still have due. No-op in demo mode / without VAPID.
 * When CRON_SECRET is set, Vercel's `Authorization: Bearer …` is required.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`)
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!dbEnabled || !pushEnabled())
    return NextResponse.json({ ok: true, skipped: true, notified: 0 });
  const result = await sendDueReminders();
  return NextResponse.json({ ok: true, ...result });
}
