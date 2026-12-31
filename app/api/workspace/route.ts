import { NextResponse } from "next/server";
import { errorResponse, requireManager } from "@/lib/server/http";
import { loadWorkspace } from "@/lib/server/workspace";

export const dynamic = "force-dynamic";

/** GET /api/workspace — signed-in manager's buildings/residents/bills in client-store shape. */
export async function GET() {
  try {
    const manager = await requireManager();
    return NextResponse.json({ mode: "live", workspace: await loadWorkspace(manager.id) });
  } catch (e) { return errorResponse(e); }
}
