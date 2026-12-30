import { NextResponse } from "next/server";
import { db, dbEnabled } from "@/lib/db";

export const dynamic = "force-dynamic";

/** GET /api/health — is the database connected? */
export async function GET() {
  if (!dbEnabled) {
    return NextResponse.json({ ok: true, mode: "demo", db: "not configured" });
  }
  try {
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true, mode: "live", db: "connected" });
  } catch {
    return NextResponse.json(
      { ok: false, mode: "live", db: "unreachable" },
      { status: 503 },
    );
  }
}
