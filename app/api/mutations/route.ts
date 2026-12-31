import { NextResponse } from "next/server";
import { errorResponse, requireManager } from "@/lib/server/http";
import { applyMutation, ApiError } from "@/lib/server/workspace";

export const dynamic = "force-dynamic";

/**
 * POST /api/mutations { type, payload }
 * Types: building.create/update, rooms.bulk, seat.rent, resident.add/status,
 * bills.generate, bill.lateFees/waiveLateFee, payment.record/status,
 * invite.create/approve/reject, complaint.create/resolve, profile.update,
 * listing.submit/moderate/verified, lead.create/stage/delete,
 * waitlist.add/delete, announcement.create/delete, expense.create/delete,
 * meter.apply, roommate.create, report.create/resolve, hold.create/status,
 * rent.increase, reminder.send (due-reminder push).
 * Auth-guarded and scoped to the signed-in manager.
 */
export async function POST(req: Request) {
  try {
    const manager = await requireManager();
    const body = await req.json().catch(() => null);
    if (!body?.type) throw new ApiError(400, "Mutation type is required.");
    const result = await applyMutation(manager, body.type, body.payload ?? {});
    return NextResponse.json({ ok: true, result });
  } catch (e) { return errorResponse(e); }
}
