import { NextResponse } from "next/server";
import { errorResponse, requireSuperAdmin } from "@/lib/server/http";
import { adminManagers, adminSetManagerStatus, ApiError } from "@/lib/server/workspace";

export const dynamic = "force-dynamic";

/** GET — Super Admin: all managers with counts + subscription. */
export async function GET() {
  try {
    await requireSuperAdmin();
    return NextResponse.json({ managers: await adminManagers() });
  } catch (e) { return errorResponse(e); }
}

/** POST { brokerId, status } — activate / suspend / trial a manager. */
export async function POST(req: Request) {
  try {
    await requireSuperAdmin();
    const body = await req.json().catch(() => null);
    if (!body?.brokerId || !body?.status)
      throw new ApiError(400, "Manager and status are required.");
    return NextResponse.json(await adminSetManagerStatus(body.brokerId, body.status));
  } catch (e) { return errorResponse(e); }
}
