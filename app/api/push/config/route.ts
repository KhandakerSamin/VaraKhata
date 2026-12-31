import { NextResponse } from "next/server";
import { pushEnabled, vapidPublicKey } from "@/lib/server/push";

export const dynamic = "force-dynamic";

/**
 * GET /api/push/config — can this deployment send web push?
 * enabled=false in demo mode / without VAPID keys; the UI then explains
 * in Bangla and stores the opt-in locally instead.
 */
export async function GET() {
  return NextResponse.json({ enabled: pushEnabled(), publicKey: vapidPublicKey() });
}
