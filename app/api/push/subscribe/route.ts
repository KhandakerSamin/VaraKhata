import { NextResponse } from "next/server";
import { dbEnabled } from "@/lib/db";
import { isValidSubscription } from "@/lib/push";
import { demoResponse, errorResponse, publicRateOk, requireManager, tooMany } from "@/lib/server/http";
import { pushEnabled, removeSubscription, saveSubscription } from "@/lib/server/push";
import { ApiError, residentByCodePhone } from "@/lib/server/workspace";

export const dynamic = "force-dynamic";

/**
 * POST /api/push/subscribe { subscription, lang?, code?, phone? }
 * Manager: signed-in session. Resident: building code + own phone
 * (no login, same identity check as bill lookup). Demo / no VAPID keys
 * -> 409, the client keeps the opt-in in localStorage instead.
 */
export async function POST(req: Request) {
  if (!dbEnabled || !pushEnabled()) return demoResponse();
  if (!publicRateOk(req, "push-sub", 20)) return tooMany();
  try {
    const body = await req.json().catch(() => null);
    if (!isValidSubscription(body?.subscription))
      throw new ApiError(400, "Invalid push subscription.");
    const sub = body.subscription;
    const base = {
      endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth,
      lang: body.lang === "en" ? "en" : "bn",
      userAgent: req.headers.get("user-agent"),
    };
    if (body.code && body.phone) {
      const found = await residentByCodePhone(String(body.code), String(body.phone));
      if (!found) throw new ApiError(404, "Building not found.");
      if (!found.tenant)
        throw new ApiError(404, "No resident with this phone in this building.");
      await saveSubscription({
        ...base, tenantId: found.tenant.id, buildingId: found.building.id,
        phone: String(body.phone),
      });
      return NextResponse.json({ ok: true, who: "resident" }, { status: 201 });
    }
    const manager = await requireManager();
    await saveSubscription({ ...base, brokerId: manager.id });
    return NextResponse.json({ ok: true, who: "manager" }, { status: 201 });
  } catch (e) { return errorResponse(e); }
}

/** DELETE /api/push/subscribe { endpoint } — endpoint possession is proof. */
export async function DELETE(req: Request) {
  if (!dbEnabled || !pushEnabled()) return demoResponse();
  try {
    const body = await req.json().catch(() => null);
    if (!body?.endpoint || typeof body.endpoint !== "string")
      throw new ApiError(400, "Endpoint is required.");
    const removed = await removeSubscription(body.endpoint);
    return NextResponse.json({ ok: true, removed });
  } catch (e) { return errorResponse(e); }
}
