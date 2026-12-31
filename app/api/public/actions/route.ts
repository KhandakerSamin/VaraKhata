import { NextResponse } from "next/server";
import { dbEnabled } from "@/lib/db";
import { demoResponse, errorResponse, publicRateOk, tooMany } from "@/lib/server/http";
import { publicAction, ApiError } from "@/lib/server/workspace";

export const dynamic = "force-dynamic";

/**
 * POST { type, payload } — no-login writes from the public feed:
 * listing.submit (pending moderation), lead.create, waitlist.add,
 * roommate.create, report.create, hold.create (48h, one active per item).
 */
export async function POST(req: Request) {
  if (!dbEnabled) return demoResponse();
  if (!publicRateOk(req, "actions", 20)) return tooMany();
  try {
    const body = await req.json().catch(() => null);
    if (!body?.type) throw new ApiError(400, "Action type is required.");
    const p = body.payload ?? {};
    if (!p.id || (body.type !== "report.create" && !String(p.phone ?? "").trim()))
      throw new ApiError(400, "Phone number is required.");
    return NextResponse.json(await publicAction(body.type, p), { status: 201 });
  } catch (e) { return errorResponse(e); }
}
